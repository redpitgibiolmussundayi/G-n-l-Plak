import SwiftUI
import AVKit

struct AirPlay: UIViewRepresentable {
    func makeUIView(context: Context) -> AVRoutePickerView { let v = AVRoutePickerView(); v.tintColor = .white.withAlphaComponent(0.8); v.activeTintColor = UIColor(Color.neon); return v }
    func updateUIView(_ v: AVRoutePickerView, context: Context) {}
}
struct Press: ButtonStyle { func makeBody(configuration c: Configuration) -> some View { c.label.contentShape(Rectangle()).scaleEffect(c.isPressed ? 0.86 : 1).opacity(c.isPressed ? 0.6 : 1).animation(.spring(response: 0.25, dampingFraction: 0.6), value: c.isPressed) } }

func semiText(_ v: Double) -> String { (v > 0.004 ? "+" : v < -0.004 ? "−" : "") + String(format: "%.2f", abs(v)).replacingOccurrences(of: ".", with: ",") }
func rateText(_ v: Double) -> String { "%" + String(format: abs(v * 100 - (v * 100).rounded()) < 0.004 ? "%.0f" : "%.2f", v * 100).replacingOccurrences(of: ".", with: ",") }

/// Dokunma alanı: yatay çekme, iki parmakla yakınlaştırma, dokunma. Dikey kaydırmayı sayfaya bırakır.
struct TouchArea: UIViewRepresentable {
    enum Phase { case began, moved, ended }
    var pan: (Phase, CGFloat, CGFloat, CGFloat) -> Void                 // aşama, toplam dx, x, genişlik
    var pinch: ((Phase, CGFloat) -> Void)? = nil
    var tap: ((CGFloat, CGFloat) -> Void)? = nil
    func makeCoordinator() -> C { C() }
    func makeUIView(context: Context) -> UIView {
        let v = UIView(), c = context.coordinator
        let p = UIPanGestureRecognizer(target: c, action: #selector(C.onPan)); p.delegate = c; p.maximumNumberOfTouches = 1; v.addGestureRecognizer(p)
        if pinch != nil { let z = UIPinchGestureRecognizer(target: c, action: #selector(C.onPinch)); z.delegate = c; v.addGestureRecognizer(z) }
        if tap != nil { v.addGestureRecognizer(UITapGestureRecognizer(target: c, action: #selector(C.onTap))) }
        return v
    }
    func updateUIView(_ v: UIView, context: Context) { context.coordinator.a = self }
    final class C: NSObject, UIGestureRecognizerDelegate {
        var a: TouchArea?
        func gestureRecognizerShouldBegin(_ g: UIGestureRecognizer) -> Bool { guard let p = g as? UIPanGestureRecognizer else { return true }; let v = p.velocity(in: p.view); return abs(v.x) > abs(v.y) }
        @objc func onPan(_ g: UIPanGestureRecognizer) { let v = g.view!; a?.pan(g.state == .began ? .began : g.state == .changed ? .moved : .ended, g.translation(in: v).x, g.location(in: v).x, v.bounds.width) }
        @objc func onPinch(_ g: UIPinchGestureRecognizer) { a?.pinch?(g.state == .began ? .began : g.state == .changed ? .moved : .ended, g.scale) }
        @objc func onTap(_ g: UITapGestureRecognizer) { a?.tap?(g.location(in: g.view).x, g.view!.bounds.width) }
    }
}

struct PlayerView: View {
    @EnvironmentObject var store: Store
    @State private var queue = false
    @State private var config = false
    @AppStorage("calmaEkrani") private var look = "manzara"
    private var scenic: Bool { look == "manzara" && store.sceneOn }
    var body: some View {
        let s = store.current
        GeometryReader { g in
            ScrollViewReader { sp in
                ScrollView(showsIndicators: false) {
                    VStack(spacing: 0) {
                        main(s, g.size).frame(minHeight: g.size.height - 54)
                            .background(alignment: .top) { if scenic { PlayerScene().frame(width: g.size.width, height: g.size.height * 0.56) } }
                        SoundDesk(config: $config).padding(.horizontal, 16).padding(.bottom, 40).id("ses")
                    }
                }
                .onAppear { if CommandLine.arguments.contains("-ses") { DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) { sp.scrollTo("ses", anchor: .top) } }; if CommandLine.arguments.contains("-ayar") { config = true } }
            }
        }
        .foregroundStyle(.white)
        .background { ZStack { Color.bg; if let s = s, let i = Covers.shared.image(s, small: true) { Image(uiImage: i).resizable().scaledToFill().blur(radius: 70, opaque: true).saturation(1.4).opacity(0.6) } else { LinearGradient(colors: [Color(red: 0.36, green: 0.13, blue: 0.2), .bg], startPoint: .top, endPoint: .bottom) }; Color.black.opacity(0.25) }.ignoresSafeArea() }
        .sheet(isPresented: $queue) { QueueView().environmentObject(store).tint(.neon).presentationDetents([.medium, .large]).preferredColorScheme(.dark) }
        .sheet(isPresented: $config) { DeskConfig().environmentObject(store).tint(.neon).preferredColorScheme(.dark) }
    }
    private func main(_ s: Song?, _ sz: CGSize) -> some View {
        let art = min(sz.width - 56, sz.height * 0.40)
        return VStack(spacing: 0) {
            if scenic {
                Color.clear.frame(height: sz.height * 0.40)
                Spacer(minLength: 8)
            } else {
            Spacer(minLength: 28)
            Cover(song: s, small: false, radius: 14).frame(width: art, height: art).shadow(color: .black.opacity(0.45), radius: 28, y: 16)
                .scaleEffect(store.playing ? 1 : 0.86).animation(.spring(response: 0.45, dampingFraction: 0.72), value: store.playing).onTapGesture { flip() }
            Spacer(minLength: 16)
            }
            HStack(alignment: .center, spacing: 14) {
                if scenic { Cover(song: s, small: false, radius: 10).frame(width: 68, height: 68).shadow(color: .black.opacity(0.5), radius: 10, y: 5).onTapGesture { flip() } }
                VStack(alignment: .leading, spacing: 3) {
                    Text(s?.title ?? "Şarkı seç").font(.title2.bold()).lineLimit(1).minimumScaleFactor(0.75)
                    Text(store.now.busy.isEmpty ? (s?.artist ?? "") : store.now.busy).font(.title3).foregroundStyle(.white.opacity(0.65)).lineLimit(1)
                }
                Spacer()
                if let s = s { Menu { SongMenu(song: s); Divider()
                    Menu { ForEach([0, 15, 30, 45, 60], id: \.self) { m in Button(m == 0 ? "Kapalı" : "\(m) dakika") { store.act("sleep", [m]) } } } label: { Label(store.now.sleep > 0 ? "Uyku: \(store.now.sleep) dk" : "Uyku zamanlayıcı", systemImage: "moon") }
                    Button { store.act("chat") } label: { Label("Gönül Dostu", systemImage: "bubble.left.and.text.bubble.right") }
                } label: { Image(systemName: "ellipsis").font(.body.weight(.bold)).frame(width: 34, height: 34).background(.white.opacity(0.14), in: Circle()) }.accessibilityLabel("Diğer") }
            }.padding(.horizontal, 28)
            Scrubber().padding(.top, 12).padding(.horizontal, 28)
            HStack {
                side("shuffle", on: store.now.shuffle, "Karışık") { store.act("shuffle", [!store.now.shuffle]) }
                Spacer()
                Button { store.step(-1) } label: { Image(systemName: "backward.fill").font(.system(size: 30)).frame(width: 60, height: 60) }.accessibilityLabel("Önceki")
                Spacer()
                Button { store.toggle() } label: { ZStack { if store.now.loading.isEmpty { Image(systemName: store.playing ? "pause.fill" : "play.fill").font(.system(size: 46)).contentTransition(.symbolEffect(.replace)) } else { ProgressView().controlSize(.large) } }.frame(width: 76, height: 72) }.accessibilityLabel(store.playing ? "Duraklat" : "Çal")
                Spacer()
                Button { store.step(1) } label: { Image(systemName: "forward.fill").font(.system(size: 30)).frame(width: 60, height: 60) }.accessibilityLabel("Sonraki")
                Spacer()
                side(store.now.repeat == "one" ? "repeat.1" : "repeat", on: store.now.repeat != "off", "Tekrar") { store.act("repeat") }
            }.buttonStyle(Press()).padding(.horizontal, 28)
            HStack(spacing: 10) { StepCell(kind: .tempo); StepCell(kind: .ton) }.padding(.horizontal, 28).padding(.top, 4)
            HStack { AirPlay().frame(width: 44, height: 44); Spacer(); Button { queue = true } label: { Image(systemName: "list.bullet").font(.title3).frame(width: 44, height: 44) }.buttonStyle(Press()).accessibilityLabel("Sırada") }.foregroundStyle(.white.opacity(0.85)).padding(.horizontal, 28).padding(.top, 4)
            Spacer(minLength: 4)
        }
    }
    private func flip() { guard store.sceneOn else { return }; Haptic.light(); withAnimation(.snappy) { look = look == "manzara" ? "kapak" : "manzara" } }
    private func side(_ i: String, on: Bool, _ l: String, _ a: @escaping () -> Void) -> some View { Button { Haptic.light(); a() } label: { Image(systemName: i).font(.body.weight(.semibold)).foregroundStyle(on ? Color.neon : .white.opacity(0.6)).frame(width: 44, height: 44) }.accessibilityLabel(l).accessibilityAddTraits(on ? .isSelected : []) }
}

/// Ses dalgası. İki parmakla yakınlaşır; yakınken çizgi ortada durur, dalga altından akar.
struct Scrubber: View {
    @EnvironmentObject var store: Store
    @State private var drag: Double?
    @State private var from = 0.0
    @State private var zoom = Double(ProcessInfo.processInfo.environment["GP_ZOOM"] ?? "") ?? 1
    @State private var zoom0 = 1.0
    var body: some View {
        let d = max(0.1, store.player.duration()), near = zoom > 1.05, vis = d / zoom, maxZoom = max(1, d / 4)
        TimelineView(.animation(minimumInterval: near ? 1.0 / 60 : 0.2, paused: !store.playing && drag == nil && !near)) { _ in
            let p = drag ?? store.player.pos(), r = max(0.25, store.num("rate", 1))
            VStack(spacing: 5) {
                Canvas { c, sz in draw(c, sz, p: p, d: d, vis: vis, near: near) }
                    .frame(height: 56)
                    .overlay { TouchArea(pan: { ph, dx, x, w in
                        if ph == .began { from = store.player.pos() }
                        drag = near ? min(d, max(0, from - Double(dx / w) * vis)) : Double(min(1, max(0, x / w))) * d
                        if ph == .ended { finish() }
                    }, pinch: { ph, s in if ph == .began { zoom0 = zoom }; let z = min(maxZoom, max(1, zoom0 * Double(s))); if (z == 1) != (zoom == 1) || (z == maxZoom) != (zoom == maxZoom) { Haptic.light() }; zoom = z },
                       tap: { x, w in drag = near ? min(d, max(0, store.player.pos() + Double(x / w - 0.5) * vis)) : Double(x / w) * d; finish() }) }
                HStack { Text(mmss(p / r)); Spacer(); if near { Button { withAnimation { zoom = 1 }; Haptic.light() } label: { Label(String(format: "%.1f×", zoom).replacingOccurrences(of: ".", with: ","), systemImage: "arrow.down.right.and.arrow.up.left").font(.caption2.weight(.semibold)).padding(.horizontal, 9).padding(.vertical, 4).background(.white.opacity(0.15), in: Capsule()) }.buttonStyle(.plain).foregroundStyle(.white) }; Spacer(); Text("-" + mmss((d - p) / r)) }.font(.caption.monospacedDigit()).foregroundStyle(.white.opacity(0.6)).frame(height: 22)
            }
        }
        .onChange(of: store.loadedId) { zoom = 1; drag = nil }
        .accessibilityElement(children: .contain).accessibilityLabel("Şarkıda ilerle").accessibilityValue(mmss(store.player.pos())).accessibilityAdjustableAction { store.player.seek(store.player.pos() + ($0 == .increment ? 10 : -10)) }
    }
    private func finish() { if let x = drag { store.player.seek(x); Haptic.light() }; DispatchQueue.main.asyncAfter(deadline: .now() + 0.2) { drag = nil } }
    private func draw(_ c: GraphicsContext, _ sz: CGSize, p: Double, d: Double, vis: Double, near: Bool) {
        let w = store.wave, n = 64.0, step = vis / n, t0 = near ? p - vis / 2 : 0, bw = sz.width / n, first = Int((t0 / step).rounded(.down)), sps = Double(w.count) / d
        for i in first...(first + Int(n) + 1) {
            let t = Double(i) * step; if t < 0 || t >= d { continue }
            let x = (t - t0) / step * bw; if x > sz.width { break }
            var v: Float = 0.12
            if !w.isEmpty { let a = min(w.count - 1, Int(t * sps)), b = min(w.count, max(a + 1, Int((t + step) * sps))); var m: Float = 0; for j in stride(from: a, to: b, by: max(1, (b - a) / 40)) { m = max(m, w[j]) }; v = m }
            let h = max(3, CGFloat(v) * sz.height)
            c.fill(Path(roundedRect: CGRect(x: x + bw * 0.2, y: (sz.height - h) / 2, width: bw * 0.6, height: h), cornerRadius: bw * 0.3), with: .color(.white.opacity(t + step / 2 < p ? 0.95 : 0.28)))
        }
        if near { c.fill(Path(roundedRect: CGRect(x: sz.width / 2 - 1, y: 0, width: 2, height: sz.height), cornerRadius: 1), with: .color(.neon)) }
    }
}

// MARK: tempo ve ton
enum Kind { case tempo, ton
    var key: String { self == .tempo ? "rate" : "semi" }; var name: String { self == .tempo ? "Tempo" : "Ton" }; var def: Double { self == .tempo ? 1 : 0 }
    var scale: Double { self == .tempo ? 100 : 1 }; var lo: Double { self == .tempo ? 0.5 : -12 }; var hi: Double { self == .tempo ? 1.5 : 12 }
    func text(_ v: Double) -> String { self == .tempo ? rateText(v) : semiText(v) }
    func snap(_ v: Double) -> Double { let k = self == .tempo ? 10000.0 : 100.0; return (min(hi, max(lo, v)) * k).rounded() / k }
}
struct Exact: ViewModifier {      // değeri elle yazma
    @EnvironmentObject var store: Store
    let kind: Kind; @Binding var show: Bool; @State private var t = ""
    func body(content: Content) -> some View {
        content.alert(kind == .tempo ? "Tempo (%50 – %150)" : "Ton (−12,00 ile +12,00)", isPresented: $show) {
            TextField(kind == .tempo ? "104,50" : "-1,25", text: $t).keyboardType(.numbersAndPunctuation)
            Button("Tamam") { if let v = Double(t.replacingOccurrences(of: ",", with: ".").replacingOccurrences(of: "−", with: "-").filter { "0123456789.-".contains($0) }) { store.set([kind.key: kind.snap(v / kind.scale)]) } }
            Button("Sıfırla", role: .destructive) { store.set([kind.key: kind.def]) }
            Button("Vazgeç", role: .cancel) {}
        }.onChange(of: show) { _, s in if s { t = kind.text(store.num(kind.key, kind.def)).filter { $0 != "%" } } }
    }
}
struct StepCell: View {
    @EnvironmentObject var store: Store
    let kind: Kind
    @AppStorage("adimTon") private var stepTon = 0.1
    @AppStorage("adimTempo") private var stepTempo = 1.0
    @State private var ask = false
    var body: some View {
        let v = store.num(kind.key, kind.def), st = kind == .tempo ? stepTempo / 100 : stepTon
        HStack(spacing: 0) {
            Button { Haptic.tick(); store.set([kind.key: kind.snap(v - st)]) } label: { Image(systemName: "minus").frame(width: 42, height: 52).contentShape(Rectangle()) }.buttonRepeatBehavior(.enabled).accessibilityLabel(kind.name + " azalt")
            Button { ask = true } label: { VStack(spacing: 1) { Text(kind.name).font(.caption2).foregroundStyle(.white.opacity(0.6)); Text(kind.text(v)).font(.callout.weight(.semibold).monospacedDigit()).foregroundStyle(abs(v - kind.def) > 0.00005 ? Color.neon : .white).lineLimit(1).minimumScaleFactor(0.7) }.frame(maxWidth: .infinity, minHeight: 52).contentShape(Rectangle()) }.accessibilityLabel("\(kind.name) \(kind.text(v)), elle yaz")
            Button { Haptic.tick(); store.set([kind.key: kind.snap(v + st)]) } label: { Image(systemName: "plus").frame(width: 42, height: 52).contentShape(Rectangle()) }.buttonRepeatBehavior(.enabled).accessibilityLabel(kind.name + " artır")
        }.buttonStyle(.plain).background(.white.opacity(0.1), in: RoundedRectangle(cornerRadius: 16, style: .continuous)).modifier(Exact(kind: kind, show: $ask))
    }
}
/// Cetvel: parmakla çekince yüzde bir hassasiyet
struct Ruler: View {
    @EnvironmentObject var store: Store
    let kind: Kind
    @State private var from = 0.0
    @State private var ask = false
    var body: some View {
        let v = store.num(kind.key, kind.def), unit = kind == .tempo ? 0.05 : 1.0, px: CGFloat = 90       // bir büyük çizgi arası
        VStack(spacing: 8) {
            HStack { Text(kind.name).font(.body.weight(.medium)); Spacer()
                Button { ask = true } label: { Text(kind.text(v)).font(.title3.weight(.semibold).monospacedDigit()).foregroundStyle(abs(v - kind.def) > 0.00005 ? Color.neon : .white) }.accessibilityLabel("\(kind.text(v)), elle yaz")
                Button { Haptic.light(); store.set([kind.key: kind.def]) } label: { Image(systemName: "arrow.counterclockwise").font(.footnote.weight(.bold)).frame(width: 32, height: 32).background(.white.opacity(0.12), in: Circle()) }.accessibilityLabel(kind.name + " sıfırla")
            }.buttonStyle(.plain)
            Canvas { c, sz in
                let mid = sz.width / 2, sub = unit / 10, a = Int(((v - Double(mid / px) * unit) / sub).rounded(.down)), b = Int(((v + Double(mid / px) * unit) / sub).rounded(.up))
                for i in a...b { let t = Double(i) * sub; if t < kind.lo - 1e-9 || t > kind.hi + 1e-9 { continue }; let x = mid + CGFloat((t - v) / unit) * px, big = i % 10 == 0, h: CGFloat = big ? 20 : i % 5 == 0 ? 13 : 8
                    c.fill(Path(CGRect(x: x - 0.75, y: 4, width: 1.5, height: h)), with: .color(.white.opacity(big ? 0.8 : 0.35)))
                    if big { c.draw(Text(kind == .tempo ? "\(Int((t * 100).rounded()))" : "\(Int(t.rounded()))").font(.caption2).foregroundStyle(.white.opacity(0.6)), at: CGPoint(x: x, y: 36)) } }
                c.fill(Path(roundedRect: CGRect(x: mid - 1.5, y: 0, width: 3, height: 28), cornerRadius: 1.5), with: .color(.neon))
            }.frame(height: 46).mask(LinearGradient(colors: [.clear, .black, .black, .clear], startPoint: .leading, endPoint: .trailing))
                .overlay { TouchArea(pan: { ph, dx, _, _ in if ph == .began { from = v }; let n = kind.snap(from - Double(dx / px) * unit); if n != v { if Int((n / (unit / 10)).rounded(.down)) != Int((v / (unit / 10)).rounded(.down)) { Haptic.tick() }; store.set([kind.key: n]) } }) }
        }.modifier(Exact(kind: kind, show: $ask))
    }
}

// MARK: ses masası
enum Desk: String, CaseIterable, Identifiable {
    case modlar, hiz, yanki, eko, kaset, plak, dolmus, d8, karaoke, yagmur, eq, genel
    var id: String { rawValue }
    var name: String { ["modlar": "Modlar", "hiz": "Tempo ve ton", "yanki": "Yankı", "eko": "Eko", "kaset": "Eski kaset", "plak": "Plak cızırtısı", "dolmus": "Dolmuş hoparlörü", "d8": "8D dönen ses", "karaoke": "Karaoke", "yagmur": "Havaya uy", "eq": "Ekolayzır", "genel": "Genel"][rawValue]! }
    var icon: String { ["modlar": "square.grid.2x2.fill", "hiz": "metronome.fill", "yanki": "building.columns.fill", "eko": "dot.radiowaves.left.and.right", "kaset": "recordingtape", "plak": "opticaldisc.fill", "dolmus": "bus.fill", "d8": "headphones", "karaoke": "music.mic", "yagmur": "cloud.rain.fill", "eq": "slider.vertical.3", "genel": "gearshape.fill"][rawValue]! }
    static func order(_ s: String) -> [Desk] { let a = s.split(separator: ",").compactMap { Desk(rawValue: String($0)) }; return a + allCases.filter { !a.contains($0) } }
}
struct SoundDesk: View {
    @EnvironmentObject var store: Store
    @Binding var config: Bool
    @AppStorage("masaSira") private var order = ""
    @AppStorage("masaGizli") private var hidden = ""
    @AppStorage("benimModlar") private var mineRaw = Data()
    @State private var naming = false
    @State private var name = ""
    private let hz = ["31", "62", "125", "250", "500", "1k", "2k", "4k", "8k", "16k"]
    private var mine: [MyPreset] { (try? JSONDecoder().decode([MyPreset].self, from: mineRaw)) ?? [] }
    var body: some View {
        VStack(spacing: 12) {
            HStack { Text("Ses masası").font(.title2.bold()); Spacer()
                Button { Haptic.light(); store.act("preset", ["orijinal"]) } label: { Text("Sıfırla").font(.subheadline.weight(.semibold)).padding(.horizontal, 14).frame(height: 34).background(.white.opacity(0.12), in: Capsule()) }
                Button { config = true } label: { Image(systemName: "slider.horizontal.3").font(.subheadline.weight(.bold)).frame(width: 34, height: 34).background(.white.opacity(0.12), in: Circle()) }.accessibilityLabel("Ses masasını düzenle")
            }.buttonStyle(Press()).padding(.horizontal, 4).frame(height: 50)
            let hide = Set(hidden.split(separator: ",").map(String.init))
            ForEach(Desk.order(order).filter { !hide.contains($0.rawValue) }) { d in
                VStack(alignment: .leading, spacing: 14) { content(d) }.padding(16).frame(maxWidth: .infinity).background(.white.opacity(0.09), in: RoundedRectangle(cornerRadius: 20, style: .continuous))
            }
        }
        .tint(.neon)
        .alert("Bu sesi mod olarak kaydet", isPresented: $naming) { TextField("Modun adı", text: $name); Button("Kaydet") { let n = name.trimmingCharacters(in: .whitespaces); if !n.isEmpty { let p = MyPreset(name: n, data: store.snapshot()); save(mine + [p]); store.apply(p); store.say("“\(n)” kaydedildi") } }; Button("Vazgeç", role: .cancel) {} }
    }
    private func save(_ a: [MyPreset]) { mineRaw = (try? JSONEncoder().encode(a)) ?? Data() }
    @ViewBuilder private func content(_ d: Desk) -> some View {
        switch d {
        case .modlar:
            HStack { Label("Modlar", systemImage: d.icon).font(.body.weight(.medium)); Spacer(); Button { name = ""; naming = true } label: { Label("Kaydet", systemImage: "plus").font(.subheadline.weight(.semibold)) }.foregroundStyle(Color.neon) }
            ScrollView(.horizontal, showsIndicators: false) { HStack(spacing: 8) {
                ForEach(mine) { p in chip(p.name, on: (store.fx["preset"] as? String) == "my-" + p.id) { store.apply(p) }.contextMenu { Button { var a = mine; if let i = a.firstIndex(of: p) { a[i].data = store.snapshot(); save(a); store.say("“\(p.name)” güncellendi") } } label: { Label("Şu anki sesle güncelle", systemImage: "arrow.triangle.2.circlepath") }; Button(role: .destructive) { save(mine.filter { $0.id != p.id }) } label: { Label("Sil", systemImage: "trash") } } }
                ForEach(store.presets) { p in chip(p.n, on: (store.fx["preset"] as? String) == p.id) { store.act("preset", [p.id]) } }
            }.padding(.horizontal, 16) }.padding(.horizontal, -16)
        case .hiz:
            Ruler(kind: .tempo); Ruler(kind: .ton)
            tog("Auto Pitch", "Hızla ton da kalkıp iner, plak gibi", "autoPitch"); tog("Doğal vokal", "Ton değişse de sesin rengi aynı kalır", "formant").disabled(store.on("autoPitch")).opacity(store.on("autoPitch") ? 0.4 : 1)
        case .yanki: fx(d, "rvbOn") { Picker("Mekân", selection: Binding(get: { store.fx["rvbType"] as? String ?? "gazino" }, set: { store.set(["rvbType": $0]) })) { Text("Oda").tag("oda"); Text("Gazino").tag("gazino"); Text("Hamam").tag("hamam"); Text("Konser").tag("konser") }.pickerStyle(.segmented); pct("Miktar", "rvbMix") }
        case .eko: fx(d, "echoOn") { pct("Miktar", "echoMix"); pct("Tekrar", "echoFb", 0...0.75); slide("Süre", "echoTime", 0.08...0.9, 0.32) { String(format: "%.2f sn", $0).replacingOccurrences(of: ".", with: ",") } }
        case .kaset: fx(d, "tapeOn") { pct("Titreme", "tapeWow"); pct("Hışırtı", "tapeHiss") }
        case .plak: fx(d, "vinylOn") { pct("Seviye", "vinyl") }
        case .dolmus: fx(d, "radioOn") { Text("Bas ve tizler kesilir, küçük teypten geliyormuş gibi olur.").font(.caption).foregroundStyle(.white.opacity(0.6)) }
        case .d8: fx(d, "d8On") { slide("Hız", "d8Speed", 0.04...0.4, 0.12) { String(format: "%.2f Hz", $0).replacingOccurrences(of: ".", with: ",") } }
        case .karaoke: fx(d, "karaokeOn") { pct("Vokal kesme", "karaoke", 0.5...1) }
        case .yagmur: fx(d, "weatherOn") { Text("Stuttgart'ta yağmur yağıyorsa arkada yağmur sesi olur.").font(.caption).foregroundStyle(.white.opacity(0.6)); pct("Yağmur sesi", "weatherAmt") }
        case .eq: fx(d, "eqOn") { HStack(spacing: 0) { ForEach(0..<10, id: \.self) { EQBar(i: $0, name: hz[$0]) } }.frame(height: 190); Button("Ekolayzırı sıfırla") { Haptic.light(); store.set(["eq": [Double](repeating: 0, count: 10), "eqPreset": "flat"]) }.font(.subheadline).foregroundStyle(Color.neon) }
        case .genel:
            Label("Genel", systemImage: d.icon).font(.body.weight(.medium))
            tog("Ön amfi", "Sesi elle yükselt ya da kıs", "preOn"); if store.on("preOn") { slide("Kazanç", "pre", -12...12, 0) { String(format: "%+.1f dB", $0).replacingOccurrences(of: ".", with: ",") } }
            tog("Şarkıların sesini eşitle", nil, "normOn")
            slide("Şarkı geçişi", "xfade", 0...12, 4) { String(format: "%.1f sn", $0).replacingOccurrences(of: ".", with: ",") }
            Toggle(isOn: Binding(get: { store.now.songFx ?? true }, set: { store.now.songFx = $0; store.act("songFx", [$0]) })) { VStack(alignment: .leading) { Text("Her şarkının ayarını hatırla"); Text("Kapalıyken aynı ses ayarı bütün şarkılarda kalır").font(.caption).foregroundStyle(.white.opacity(0.6)) } }
        }
    }
    private func chip(_ t: String, on: Bool, _ a: @escaping () -> Void) -> some View { Button { Haptic.light(); a() } label: { Text(t).font(.subheadline.weight(.medium)).padding(.horizontal, 14).padding(.vertical, 9).background(on ? Color.neon : .white.opacity(0.12), in: Capsule()) }.buttonStyle(.plain).accessibilityAddTraits(on ? .isSelected : []) }
    private func b(_ k: String) -> Binding<Bool> { Binding(get: { store.on(k) }, set: { Haptic.tick(); store.set([k: $0]) }) }
    private func tog(_ n: String, _ sub: String?, _ k: String) -> some View { Toggle(isOn: b(k)) { VStack(alignment: .leading) { Text(n); if let s = sub { Text(s).font(.caption).foregroundStyle(.white.opacity(0.6)) } } } }
    @ViewBuilder private func fx<C: View>(_ d: Desk, _ k: String, @ViewBuilder _ c: () -> C) -> some View { Toggle(isOn: b(k).animation(.snappy)) { Label(d.name, systemImage: d.icon).font(.body.weight(.medium)) }; if store.on(k) { c() } }
    private func pct(_ n: String, _ k: String, _ r: ClosedRange<Double> = 0...1) -> some View { slide(n, k, r, 0.3) { "%\(Int(($0 * 100).rounded()))" } }
    private func slide(_ n: String, _ k: String, _ r: ClosedRange<Double>, _ d: Double, _ f: @escaping (Double) -> String) -> some View {
        VStack(spacing: 2) { HStack { Text(n).font(.subheadline); Spacer(); Text(f(store.num(k, d))).font(.subheadline.monospacedDigit()).foregroundStyle(.white.opacity(0.65)) }
            Slider(value: Binding(get: { min(r.upperBound, max(r.lowerBound, store.num(k, d))) }, set: { v in let x = (v * 100).rounded() / 100; if abs(x - store.num(k, d)) > 0.004 { store.set([k: x]) } }), in: r).accessibilityLabel(n) }
    }
}
struct DeskConfig: View {
    @EnvironmentObject var store: Store
    @Environment(\.dismiss) private var dismiss
    @AppStorage("masaSira") private var order = ""
    @AppStorage("masaGizli") private var hidden = ""
    @AppStorage("adimTon") private var stepTon = 0.1
    @AppStorage("adimTempo") private var stepTempo = 1.0
    @AppStorage("calmaEkrani") private var look = "manzara"
    var body: some View {
        NavigationStack {
            List {
                Section { Picker("Çalma ekranı", selection: $look) { Text("Stuttgart manzarası").tag("manzara"); Text("Büyük kapak").tag("kapak") } } footer: { Text("Çalarken kapağa dokununca da değişir. Manzaranın saati ve havası Ben sekmesinde.") }
                Section("+ ve − kaçar kaçar gitsin") {
                    Picker("Ton", selection: $stepTon) { ForEach([0.01, 0.05, 0.1, 0.25, 0.5, 1], id: \.self) { Text(String(format: "%.2f", $0).replacingOccurrences(of: ".", with: ",")).tag($0) } }
                    Picker("Tempo", selection: $stepTempo) { ForEach([0.01, 0.1, 0.5, 1, 2, 5], id: \.self) { Text(rateText($0 / 100)).tag($0) } }
                }
                Section { ForEach(Desk.order(order)) { d in Toggle(isOn: Binding(get: { !set.contains(d.rawValue) }, set: { on in var s = set; if on { s.remove(d.rawValue) } else { s.insert(d.rawValue) }; hidden = s.sorted().joined(separator: ",") })) { Label(d.name, systemImage: d.icon) .labelStyle(.titleAndIcon).listItemTint(.neon) } }.onMove { f, t in var a = Desk.order(order); a.move(fromOffsets: f, toOffset: t); order = a.map(\.rawValue).joined(separator: ",") } } header: { Text("Ses masasında ne görünsün") } footer: { Text("Sağdaki çizgilerden tutup sürükleyerek sırasını değiştir. Gizlediğin efekt açıksa çalmaya devam eder.") }
                Section { Button("Fabrika düzenine dön", role: .destructive) { order = ""; hidden = ""; stepTon = 0.1; stepTempo = 1 } }
            }.environment(\.editMode, .constant(.active)).navigationTitle("Düzenle").navigationBarTitleDisplayMode(.inline).toolbar { ToolbarItem(placement: .confirmationAction) { Button("Bitti") { dismiss() } } }
        }
    }
    private var set: Set<String> { Set(hidden.split(separator: ",").map(String.init)) }
}
/// Dikey ekolayzır çubuğu: sayfa kayarken bozulmasın diye UIControl
final class VTrack: UIControl { var on: (CGFloat) -> Void = { _ in }
    override func beginTracking(_ t: UITouch, with e: UIEvent?) -> Bool { on(t.location(in: self).y / max(1, bounds.height)); return true }
    override func continueTracking(_ t: UITouch, with e: UIEvent?) -> Bool { on(t.location(in: self).y / max(1, bounds.height)); return true }
    override func gestureRecognizerShouldBegin(_ g: UIGestureRecognizer) -> Bool { false } }
struct VTouch: UIViewRepresentable { var on: (CGFloat) -> Void; func makeUIView(context: Context) -> VTrack { VTrack() }; func updateUIView(_ v: VTrack, context: Context) { v.on = on } }
struct EQBar: View {
    @EnvironmentObject var store: Store
    let i: Int; let name: String
    var body: some View {
        let g = (store.fx["eq"] as? [NSNumber])?.map(\.doubleValue) ?? [], v = i < g.count ? g[i] : 0
        VStack(spacing: 4) {
            Text(v == 0 ? "0" : String(format: v == v.rounded() ? "%+.0f" : "%+.1f", v)).font(.system(size: 10).monospacedDigit()).foregroundStyle(.secondary)
            GeometryReader { geo in let h = geo.size.height, y = (1 - (v + 12) / 24) * h
                ZStack(alignment: .top) { Capsule().fill(.white.opacity(0.12)).frame(width: 5); Capsule().fill(Color.neon).frame(width: 5, height: abs(y - h / 2)).offset(y: min(y, h / 2)); Circle().fill(.white).frame(width: 20, height: 20).offset(y: min(h - 20, max(0, y - 10))) }.frame(maxWidth: .infinity)
                    .overlay { VTouch { q in let x = min(12, max(-12, (((1 - q) * 24 - 12) * 2).rounded() / 2)); if x != v { var a = g.count == 10 ? g : [Double](repeating: 0, count: 10); a[i] = x; Haptic.tick(); store.set(["eq": a, "eqPreset": "custom"]) } } }
            }
            Text(name).font(.system(size: 10)).foregroundStyle(.secondary)
        }.accessibilityElement().accessibilityLabel("\(name) hertz").accessibilityValue("\(Int(v)) desibel")
    }
}
