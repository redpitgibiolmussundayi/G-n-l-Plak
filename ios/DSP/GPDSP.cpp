#include "GPDSP.h"
#include "signalsmith-stretch.h"
#include <atomic>
#include <cmath>
#include <complex>
#include <cstring>
#include <memory>
#include <vector>
namespace {
constexpr int B = GP_BLOCK;
constexpr double PI = 3.14159265358979323846;

struct Biquad {                       // Web Audio formülleri
  double b0 = 1, b1 = 0, b2 = 0, a1 = 0, a2 = 0, z[2][2] = {};
  void set(double B0, double B1, double B2, double A0, double A1, double A2) { b0 = B0 / A0; b1 = B1 / A0; b2 = B2 / A0; a1 = A1 / A0; a2 = A2 / A0; }
  void lowpass(double f, double sr, double q = 1) { double w = 2 * PI * f / sr, al = sin(w) / (2 * pow(10, q / 20)), c = cos(w); set((1 - c) / 2, 1 - c, (1 - c) / 2, 1 + al, -2 * c, 1 - al); }
  void highpass(double f, double sr, double q = 1) { double w = 2 * PI * f / sr, al = sin(w) / (2 * pow(10, q / 20)), c = cos(w); set((1 + c) / 2, -1 - c, (1 + c) / 2, 1 + al, -2 * c, 1 - al); }
  void peak(double f, double sr, double q, double g) { double A = pow(10, g / 40), w = 2 * PI * f / sr, al = sin(w) / (2 * q), c = cos(w); set(1 + al * A, -2 * c, 1 - al * A, 1 + al / A, -2 * c, 1 - al / A); }
  void shelf(bool hi, double f, double sr, double g) {
    double A = pow(10, g / 40), w = 2 * PI * f / sr, c = cos(w), al = sin(w) / 2 * sqrt(2.0), s = 2 * sqrt(A) * al, k = hi ? -1 : 1;
    set(A * ((A + 1) - k * (A - 1) * c + s), k * 2 * A * ((A - 1) - k * (A + 1) * c), A * ((A + 1) - k * (A - 1) * c - s),
        (A + 1) + k * (A - 1) * c + s, -k * 2 * ((A - 1) + k * (A + 1) * c), (A + 1) + k * (A - 1) * c - s);
  }
  inline float run(int c, float x) { double y = b0 * x + z[c][0]; z[c][0] = b1 * x - a1 * y + z[c][1]; z[c][1] = b2 * x - a2 * y; return (float)y; }
  void clear() { memset(z, 0, sizeof z); }
};

struct Rand { double r; double u() { r = fmod(r * 16807, 2147483647); return r / 2147483647; } double s() { return u() * 2 - 1; } };

struct FFT {                          // 2B noktalı karmaşık FFT
  static constexpr int N = 2 * B; std::vector<std::complex<float>> w; std::vector<int> rev;
  FFT() : w(N / 2), rev(N) { for (int i = 0; i < N / 2; i++) w[i] = std::polar(1.f, float(-2 * PI * i / N)); int bits = 0; while ((1 << bits) < N) bits++; for (int i = 0; i < N; i++) { int r = 0; for (int b = 0; b < bits; b++) if (i >> b & 1) r |= 1 << (bits - 1 - b); rev[i] = r; } }
  void run(std::complex<float> *x, bool inv) const {
    for (int i = 0; i < N; i++) if (i < rev[i]) std::swap(x[i], x[rev[i]]);
    for (int len = 2; len <= N; len <<= 1) { int h = len / 2, st = N / len;
      for (int i = 0; i < N; i += len) for (int j = 0; j < h; j++) { float wr = w[j * st].real(), wi = inv ? -w[j * st].imag() : w[j * st].imag(); auto a = x[i + j], b = x[i + j + h]; float br = b.real() * wr - b.imag() * wi, bi = b.real() * wi + b.imag() * wr; x[i + j] = {a.real() + br, a.imag() + bi}; x[i + j + h] = {a.real() - br, a.imag() - bi}; } }
  }
};

struct Reverb {                       // parçalı evrişim; IR web'dekiyle aynı
  static constexpr int K = B + 1; FFT fft; int type = -1; double sr = 0; int P = 0, head = 0;
  std::vector<float> hr[2], hi[2], xr[2], xi[2], last[2]; std::vector<std::complex<float>> t;
  Reverb() : t(FFT::N) {}
  void load(int ty, double s) {
    if (ty == type && s == sr) return; type = ty; sr = s;
    static const double PP[4][5] = {{0.8, 3.2, 0.006, 6500, 0}, {2.3, 2.6, 0.022, 5200, 0}, {3.0, 1.9, 0.010, 9500, 1}, {3.8, 2.4, 0.030, 4300, 0}};
    static const int nameLen[4] = {3, 6, 5, 6}; const double *q = PP[ty];
    int len = (int)lround(sr * q[0]); P = (len + B - 1) / B; Rand rn{12345.0 + nameLen[ty] * 777}; std::vector<float> d[2];
    for (int c = 0; c < 2; c++) {
      d[c].assign(P * B, 0); double a = exp(-2 * PI * q[3] / sr), lp = 0, e = 0; int p0 = (int)lround(q[2] * sr);
      for (int i = 0; i < len; i++) { double n = i < p0 ? 0 : rn.s() * pow(1 - (double)i / len, q[1]); lp = lp * a + n * (1 - a); d[c][i] = (float)lp; e += lp * lp; }
      if (q[4]) { const double tp[5] = {0.031, 0.047, 0.069, 0.093, 0.121}; for (int k = 0; k < 5; k++) { int i = (int)lround((tp[k] + c * 0.004) * sr); if (i < len) d[c][i] += float((0.5 - k * 0.07) * (k % 2 ? -1 : 1) * sqrt(e / len) * 30); } }
      double g = 1 / sqrt(e / len * sr * 0.5 + 1e-9); for (auto &v : d[c]) v *= (float)g;
    }
    double pw = 0; for (auto &c : d) for (float v : c) pw += (double)v * v;          // ConvolverNode normalize
    float sc = float(0.00125 / std::max(0.000125, sqrt(pw / (2.0 * len))) * 44100 / sr);
    for (int c = 0; c < 2; c++) {
      hr[c].assign(P * K, 0); hi[c].assign(P * K, 0); xr[c].assign(P * K, 0); xi[c].assign(P * K, 0); last[c].assign(B, 0);
      for (int p = 0; p < P; p++) { for (int i = 0; i < FFT::N; i++) t[i] = i < B ? d[c][p * B + i] * sc : 0.f; fft.run(t.data(), false); for (int k = 0; k < K; k++) { hr[c][p * K + k] = t[k].real(); hi[c][p * K + k] = t[k].imag(); } }
    }
    head = 0;
  }
  void clear() { for (int c = 0; c < 2; c++) { std::fill(xr[c].begin(), xr[c].end(), 0); std::fill(xi[c].begin(), xi[c].end(), 0); std::fill(last[c].begin(), last[c].end(), 0); } }
  void run(const float *in[2], float *out[2]) {
    if (type < 0) return; head = (head + P - 1) % P; float yr[K], yi[K];
    for (int c = 0; c < 2; c++) {
      for (int i = 0; i < B; i++) { t[i] = last[c][i]; t[i + B] = in[c][i]; last[c][i] = in[c][i]; }
      fft.run(t.data(), false); for (int k = 0; k < K; k++) { xr[c][head * K + k] = t[k].real(); xi[c][head * K + k] = t[k].imag(); }
      memset(yr, 0, sizeof yr); memset(yi, 0, sizeof yi);
      for (int p = 0; p < P; p++) { int q = (head + p) % P; const float *a = &xr[c][q * K], *b = &xi[c][q * K], *u = &hr[c][p * K], *v = &hi[c][p * K]; for (int k = 0; k < K; k++) { yr[k] += a[k] * u[k] - b[k] * v[k]; yi[k] += a[k] * v[k] + b[k] * u[k]; } }
      for (int k = 0; k < K; k++) t[k] = {yr[k], yi[k]}; for (int k = 1; k < B; k++) t[FFT::N - k] = {yr[k], -yi[k]};
      fft.run(t.data(), true); for (int i = 0; i < B; i++) out[c][i] = t[i + B].real() / FFT::N;
    }
  }
};

struct Smooth { float v = 0, t = 0, k = 0.0006f; void snap() { v = t; } inline float next() { return v += (t - v) * k; } };

struct Delay { std::vector<float> d[2]; int n = 0, w = 0; void init(int len) { n = len; for (auto &c : d) c.assign(n, 0); w = 0; } void clear() { for (auto &c : d) std::fill(c.begin(), c.end(), 0); }
  inline float get(int c, double del) const { double p = w - del; while (p < 0) p += n; int i = (int)p; float f = float(p - i); int j = i + 1 == n ? 0 : i + 1; return d[c][i % n] * (1 - f) + d[c][j] * f; } };

struct Block { float s[2][B]; double pos, step; uint32_t gen; bool end; };
constexpr int NB = 16;
constexpr int TAPS = 32, PH = 512;
}

struct GPDSP {
  double sr = 44100, frames = 0; GPParams p{};
  signalsmith::stretch::SignalsmithStretch<float> st{1234}; bool stretch = false, stStart = true; double frac = 0;
  double lpos = 0; int64_t inPos = 0; bool endSent = false; int fadeIn = 0;
  std::vector<float> hist[2]; std::vector<float> sinc; float sincCut = -1; double vrate = 1;
  Biquad kb, kh, eq[10], hp, lp, elp, hhp, rlp; Reverb rv; int rvTail = 0; Delay wow, echo;
  Smooth gIn, gPre, kA, dry, wet, echoWet, echoFb, echoT, wowD, flD, hissG, crG, rainG, panD, master, fade;
  double tWow = 0, tFl = 0, tPan = 0; std::vector<float> hiss[2], crack[2], rain[2]; size_t iH = 0, iC = 0, iR = 0; float env = 1;
  Block ring[NB]; std::atomic<uint32_t> wr{0}, rd{0}, gen{1}; int rdOff = 0;
  std::atomic<bool> playing{false}, ended{false}; std::atomic<float> duck{1}, lv[4]; std::atomic<double> hpos{0}; float pg = 0, dg = 1; std::atomic<bool> idle{true};

  void coeffs() {
    double nyq = sr / 2 - 200; static const double F[10] = {31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000}; float boost = 0;
    for (int i = 0; i < 10; i++) { float g = p.eqOn ? p.eq[i] : 0; boost = std::max(boost, g); double f = std::min(F[i], nyq); if (i == 0) eq[i].shelf(false, f, sr, g); else if (i == 9) eq[i].shelf(true, f, sr, g); else eq[i].peak(f, sr, 1.1, g); }
    gPre.t = p.preOn ? powf(10, p.pre / 20) : powf(10, -boost * 0.6f / 20);
    double h = 10, l = nyq; if (p.tapeOn) { h = 70; l = 7800; } if (p.vinylOn) { h = std::max(h, 40.); l = std::min(l, 12500.); } if (p.radioOn) { h = 420; l = 3300; } if (p.night) l = std::min(l, 8500.);
    hp.highpass(h, sr, 0.7); lp.lowpass(std::min(l, nyq), sr, 0.7);
    kb.lowpass(160, sr); kh.highpass(7000, sr); elp.lowpass(3600, sr); hhp.highpass(2500, sr); rlp.lowpass(5200, sr);
    float k = p.karaokeOn ? p.karaoke : 0; kA.t = k; gIn.t = powf(10, p.normDb / 20) * (k > 0 ? 1 + k * 0.35f : 1);
    wowD.t = p.tapeOn ? 0.0024f * p.tapeWow : 0; flD.t = p.tapeOn ? 0.00035f * p.tapeWow : 0; hissG.t = p.tapeOn ? 0.018f * p.tapeHiss : 0; crG.t = p.vinylOn ? 0.32f * p.vinyl : 0; rainG.t = p.rain;
    wet.t = p.rvbOn ? p.rvbMix * 1.25f : 0; dry.t = p.rvbOn ? 1 - p.rvbMix * 0.35f : 1;
    echoT.t = p.echoTime; echoT.k = 0.0002f; echoFb.t = p.echoOn ? p.echoFb : 0; echoWet.t = p.echoOn ? p.echoMix : 0; panD.t = p.d8On ? 0.85f : 0;
    master.t = (p.radioOn ? 1.6f : 1) * (p.night ? 0.82f : 1);
    if (p.rvbOn) rv.load(p.rvbType, sr);
    if (stretch) tune();
  }
  void tune() { st.setTransposeSemitones(p.autoPitch ? 0 : p.semi, float(8000 / sr)); st.setFormantFactor(1, p.formant); st.setFormantBase(0); }
  bool wantStretch() const { return !p.autoPitch && (fabsf(p.rate - 1) > 0.0005f || fabsf(p.semi) > 0.0005f); }
  double rate() const { return std::max(0.25f, std::min(3.f, p.rate)); }
  void noises() {
    auto mk = [&](std::vector<float> *o, int kind) { Rand r{kind == 1 ? 99. : kind == 2 ? 4242. : 7.}; int len = int(sr * (kind == 1 ? 5 : kind == 2 ? 6 : 3));
      for (int c = 0; c < 2; c++) { auto &d = o[c]; d.assign(len, 0); if (kind == 0) { for (auto &v : d) v = (float)r.s(); continue; }
        if (kind == 2) { double a = 0, b = 0; for (auto &v : d) { double w = r.s(); a = a * .86 + w * .14; b = b * .995 + w * .005; v = float(a * .5 + b * 1.2); } int n = int(lround(len / sr * 140)); for (int k = 0; k < n; k++) { int at = int(r.u() * (len - 600)); double amp = .05 + r.u() * .25; int w = 30 + int(r.u() * 220); double f = .2 + r.u() * .5; for (int j = 0; j < w; j++) d[at + j] += float(amp * exp(-j / (w * .22)) * sin(j * f)); } continue; }
        double rum = 0; for (auto &v : d) { rum = rum * .995 + r.s() * .005; v = float(rum * .6); } int n = int(lround(len / sr * 26)); for (int k = 0; k < n; k++) { int at = int(r.u() * (len - 400)); double amp = (r.u() < .12 ? .9 : .25); amp *= r.u() < .5 ? -1 : 1; int w = 8 + int(r.u() * 60); for (int j = 0; j < w; j++) d[at + j] += float(amp * exp(-j / (w * .25)) * (r.s() > -.2 ? 1 : -.5)); } } };
    mk(hiss, 0); mk(crack, 1); mk(rain, 2); iH = iC = iR = 0;
  }
  void restart(double pos) {
    lpos = std::max(0., std::min(pos, frames)); frac = 0; endSent = false; fadeIn = 480; stretch = stretch ? !p.autoPitch : wantStretch();
    if (stretch) { inPos = (int64_t)llround(lpos); lpos = (double)inPos; stStart = true; st.reset(); tune(); }
    else { int64_t i = (int64_t)floor(lpos); frac = lpos - i; inPos = i - TAPS / 2; for (auto &h : hist) h.clear(); vrate = p.autoPitch ? rate() : 1; }
  }
  void makeSinc(float cut) { if (fabsf(cut - sincCut) < 0.002f) return; sincCut = cut; sinc.resize((PH + 1) * TAPS); for (int q = 0; q <= PH; q++) { double sum = 0; for (int i = 0; i < TAPS; i++) { double x = i - TAPS / 2 + 1 - (double)q / PH, y = fabs(x) < 1e-9 ? 1 : sin(PI * x * cut) / (PI * x * cut), w = fabs(x) >= TAPS / 2 ? 0 : 0.42 + 0.5 * cos(2 * PI * x / TAPS) + 0.08 * cos(4 * PI * x / TAPS); sinc[q * TAPS + i] = float(y * w); sum += y * w; } for (int i = 0; i < TAPS; i++) sinc[q * TAPS + i] /= (float)sum; } }
  int variNeed() const { double e = frac + vrate * B; return std::max(0, (int)floor(e) + TAPS + 2 - (int)hist[0].size()); }
  int need() const { if (!stretch) return variNeed(); int n = (int)floor(frac + rate() * B); return stStart ? n + st.outputSeekLength((float)rate()) : n; }

  void core(const float *l, const float *r, int n, float *o[2]) {
    const float *in[2] = {l, r};
    if (stretch) {
      int off = 0; if (stStart) { int q = st.outputSeekLength((float)rate()); st.outputSeek(in, q); stStart = false; off = q; }
      double e = frac + rate() * B; int m = (int)floor(e); frac = e - m; const float *i2[2] = {l + off, r + off}; st.process(i2, n - off, o, B); (void)m; return;
    }
    for (int c = 0; c < 2; c++) hist[c].insert(hist[c].end(), in[c], in[c] + n);
    float cut = vrate > 1 ? float(1 / vrate) : 1.f; makeSinc(cut); double x = frac;
    for (int i = 0; i < B; i++) { int k = (int)x; double f = (x - k) * PH; int q = (int)f; float g = float(f - q); const float *a = &sinc[q * TAPS], *b = &sinc[std::min(q + 1, PH) * TAPS];
      for (int c = 0; c < 2; c++) { const float *h = &hist[c][k + 1]; float s = 0; for (int j = 0; j < TAPS; j++) s += h[j] * (a[j] + g * (b[j] - a[j])); o[c][i] = s; } x += vrate; }
    int d = (int)x; for (auto &h : hist) h.erase(h.begin(), h.begin() + d); frac = x - d; vrate += ((p.autoPitch ? rate() : 1) - vrate) * 0.5; if (fabs(vrate - (p.autoPitch ? rate() : 1)) < 1e-4) vrate = p.autoPitch ? rate() : 1;
  }
  void process(const float *l, const float *r, int n) {
    if (endSent) return; Block &bk = ring[wr.load() % NB]; float *o[2] = {bk.s[0], bk.s[1]}; double used = stretch ? rate() * B : vrate * B; core(l, r, n, o); inPos += n;
    float x[2][B], w[2][B]; const float *rin[2] = {x[0], x[1]}; float *rout[2] = {w[0], w[1]};
    for (int i = 0; i < B; i++) {
      float a = o[0][i], b = o[1][i]; if (fadeIn > 0) { float g = 1 - fadeIn-- / 480.f; a *= g; b *= g; }
      float gi = gIn.next(), k = kA.next(), pre = gPre.next(); a *= gi; b *= gi;
      if (k > 1e-4f) { float m = kb.run(0, (a + b) * 0.5f) * k, ha = kh.run(0, a) * k * .5f, hb = kh.run(1, b) * k * .5f, A = a - k * b + m + ha, C = b - k * a + m + hb; a = A; b = C; }
      float s[2] = {a * pre, b * pre}; float wd = wowD.next(), fd = flD.next(); double del = 0;
      tWow += 0.55 / sr; tFl += 6.3 / sr; if (tWow >= 1) tWow -= 1; if (tFl >= 1) tFl -= 1;
      del = (0.008 + (wd > 1e-7f ? wd * sin(2 * PI * tWow) : 0) + (fd > 1e-7f ? fd * sin(2 * PI * tFl) : 0)) * sr;
      for (int c = 0; c < 2; c++) { for (auto &q : eq) s[c] = q.run(c, s[c]); s[c] = lp.run(c, hp.run(c, s[c])); wow.d[c][wow.w] = s[c]; x[c][i] = wow.get(c, del); }
      if (++wow.w == wow.n) wow.w = 0;
    }
    if (wet.t > 0) rvTail = rv.P + 2; bool rvb = rv.type >= 0 && rvTail > 0; if (rvb) { rv.run(rin, rout); if (wet.t <= 0) rvTail--; }
    double dur = frames, outRate = std::max(0.25, used / B); double xf = p.xfade * sr;
    for (int i = 0; i < B; i++) {
      float d = dry.next(), we = wet.next(), et = echoT.next(), ef = echoFb.next(), ew = echoWet.next(), y[2];
      for (int c = 0; c < 2; c++) { float e = echo.get(c, et * sr); echo.d[c][echo.w] = x[c][i] + elp.run(c, e) * ef; y[c] = x[c][i] * d + (rvb ? w[c][i] * we : 0) + e * ew; }
      if (++echo.w == echo.n) echo.w = 0;
      float pd = panD.next(); if (pd > 1e-4f) { tPan += p.d8Speed / sr; if (tPan >= 1) tPan -= 1; float q = pd * (float)sin(2 * PI * tPan), a = y[0], b = y[1]; if (q <= 0) { float t = (q + 1) * float(PI / 2); y[0] = a + b * cosf(t); y[1] = b * sinf(t); } else { float t = q * float(PI / 2); y[0] = a * cosf(t); y[1] = b + a * sinf(t); } }
      float hg = hissG.next(), cg = crG.next(), rg = rainG.next(), mg = master.next();
      if (hg > 1e-6f) { for (int c = 0; c < 2; c++) y[c] += hhp.run(c, hiss[c][iH]) * hg; if (++iH >= hiss[0].size()) iH = 0; }
      if (cg > 1e-6f) { for (int c = 0; c < 2; c++) y[c] += crack[c][iC] * cg; if (++iC >= crack[0].size()) iC = 0; }
      if (rg > 1e-6f) { for (int c = 0; c < 2; c++) y[c] += rlp.run(c, rain[c][iR]) * rg; if (++iR >= rain[0].size()) iR = 0; }
      double at = lpos + i * outRate, rem = (dur - at) / outRate, stt = at / outRate; float f = 1; if (xf > 0) { if (rem < xf) f *= (float)std::max(0., rem / xf); if (stt < 0.8 * sr) f *= 0.3f + float(stt / (0.8 * sr)) * 0.7f; }
      y[0] *= mg; y[1] *= mg; float pk = std::max(fabsf(y[0]), fabsf(y[1])), tg = pk > 0.89f ? 0.89f / pk : 1; env = tg < env ? tg + (env - tg) * 0.9f : env + (1 - env) * float(1 / (0.12 * sr));
      for (int c = 0; c < 2; c++) o[c][i] = std::max(-0.99f, std::min(0.99f, y[c] * env * 1.068f)) * f;
    }
    bk.pos = lpos; bk.step = outRate; bk.gen = gen.load(); lpos += used; bk.end = lpos >= frames; if (bk.end) endSent = true; wr.fetch_add(1, std::memory_order_release);
  }
};

GPDSP *gp_create(void) { auto *d = new GPDSP(); d->p.rate = 1; d->p.xfade = 0; gp_open(d, 44100, 0); return d; }
void gp_destroy(GPDSP *d) { delete d; }
void gp_open(GPDSP *d, double sr, double frames) {
  bool ch = sr != d->sr || d->hiss[0].empty(); d->sr = sr; d->frames = frames;
  if (ch) { d->st.presetDefault(2, (float)sr); d->wow.init(int(sr * 0.1)); d->echo.init(int(sr * 2)); d->noises(); d->rv.type = -1; }
  d->wow.clear(); d->echo.clear(); d->rv.clear(); d->env = 1; for (auto &e : d->eq) e.clear(); d->hp.clear(); d->lp.clear(); d->elp.clear(); d->kb.clear(); d->kh.clear();
  d->stretch = false; d->coeffs(); for (Smooth *s : {&d->gIn, &d->gPre, &d->kA, &d->dry, &d->wet, &d->echoWet, &d->echoFb, &d->echoT, &d->master, &d->panD}) s->snap(); gp_seek(d, 0);
}
void gp_seek(GPDSP *d, double f) { d->wow.clear(); d->gen.fetch_add(1); d->ended = false; d->restart(f); d->hpos = d->lpos; }
void gp_params(GPDSP *d, const GPParams *p) {
  bool sw; d->p = *p; sw = d->stretch ? d->p.autoPitch : d->wantStretch(); d->coeffs(); if (sw && !d->endSent) {
    uint32_t w = d->wr.load(); if (w - d->rd.load() > 3) { Block &b = d->ring[(w - 1) % NB]; for (int i = 0; i < 480; i++) for (auto &c : b.s) c[B - 480 + i] *= 1 - i / 480.f; }   // geçişte tık sesi olmasın
    d->wow.clear(); d->restart(d->lpos);
  }
}
int64_t gp_input_pos(GPDSP *d) { return d->inPos; }
int gp_need(GPDSP *d) { return d->need(); }
bool gp_room(GPDSP *d) { return !d->endSent && d->wr.load() - d->rd.load(std::memory_order_acquire) < (uint32_t)NB; }
void gp_process(GPDSP *d, const float *l, const float *r, int n) { d->process(l, r, n); }
void gp_render(GPDSP *d, float *l, float *r, int n) {
  float e[2] = {0, 0}, pk[2] = {0, 0}; uint32_t g = d->gen.load(); int i = 0; float tgt = d->playing.load() ? 1 : 0, dk = d->duck.load(); const float step = 1.f / 900;
  while (i < n) {
    if (tgt == 0 && d->pg <= 0) break;
    uint32_t r0 = d->rd.load(std::memory_order_relaxed); if (r0 == d->wr.load(std::memory_order_acquire)) break;
    Block &b = d->ring[r0 % NB]; if (b.gen != g) { d->rdOff = 0; d->rd.store(r0 + 1, std::memory_order_release); continue; }
    while (i < n && d->rdOff < B) { d->pg += tgt > d->pg ? std::min(step, tgt - d->pg) : std::max(-step, tgt - d->pg); d->dg += (dk - d->dg) * 0.0004f; float v = d->pg * d->dg, a = b.s[0][d->rdOff] * v, c = b.s[1][d->rdOff] * v; l[i] = a; r[i] = c; e[0] += a * a; e[1] += c * c; pk[0] = std::max(pk[0], fabsf(a)); pk[1] = std::max(pk[1], fabsf(c)); i++; d->rdOff++; if (tgt == 0 && d->pg <= 0) break; }
    if (d->gen.load() == g) d->hpos = b.pos + d->rdOff * b.step;
    if (d->rdOff >= B) { d->rdOff = 0; if (b.end) d->ended = true; d->rd.store(r0 + 1, std::memory_order_release); }
  }
  for (; i < n; i++) l[i] = r[i] = 0;
  d->lv[0] = sqrtf(e[0] / std::max(1, n)); d->lv[1] = pk[0]; d->lv[2] = sqrtf(e[1] / std::max(1, n)); d->lv[3] = pk[1];
}
void gp_set_playing(GPDSP *d, bool v) { d->playing = v; }
void gp_set_duck(GPDSP *d, float v) { d->duck = v; }
double gp_pos(GPDSP *d) { return d->hpos.load(); }
bool gp_ended(GPDSP *d) { return d->ended.load(); }
void gp_levels(GPDSP *d, float o[4]) { for (int i = 0; i < 4; i++) o[i] = d->lv[i].load(); }
