import SwiftUI
import AVKit

struct AirPlay: UIViewRepresentable {
    func makeUIView(context: Context) -> AVRoutePickerView { let v = AVRoutePickerView(); v.tintColor = .white.withAlphaComponent(0.8); v.activeTintColor = UIColor(Color.neon); return v }
    func updateUIView(_ v: AVRoutePickerView, context: Context) {}
}

struct PlayerView: View {
    @EnvironmentObject var store: Store
    @State private var sound = false
    @State private var queue = false
    var body: some View {
        let s = store.current
        GeometryReader { g in
            let art = min(g.size.width - 56, g.size.height * 0.42)
            VStack(spacing: 0) {
                Spacer(minLength: 26)
                Cover(song: s, small: false, radius: 14).frame(width: art, height: art).shadow(color: .black.opacity(0.45), radius: 28, y: 16)
                    .scaleEffect(store.playing ? 1 : 0.86).animation(.spring(response: 0.45, dampingFraction: 0.72), value: store.playing)
                Spacer(minLength: 18)
                HStack(alignment: .center) {
                    VStack(alignment: .leading, spacing: 3) {
                        Text(s?.title ?? "Şarkı seç").font(.title2.bold()).lineLimit(1).minimumScaleFactor(0.75)
                        Text(store.now.busy.isEmpty ? (s?.artist ?? "") : store.now.busy).font(.title3).foregroundStyle(.white.opacity(0.65)).lineLimit(1)
                    }
                    Spacer()
                    if let s = s { Menu { SongMenu(song: s); Divider()
                        Menu { ForEach([0, 15, 30, 45, 60], id: \.self) { m in Button(m == 0 ? "Kapalı" : "\(m) dakika") { store.act("sleep", [m]) } } } label: { Label(store.now.sleep > 0 ? "Uyku: \(store.now.sleep) dk" : "Uyku zamanlayıcı", systemImage: "moon") }
                        Button { store.act("chat") } label: { Label("Gönül Dostu", systemImage: "bubble.left.and.text.bubble.right") }
                    } label: { Image(systemName: "ellipsis").font(.body.weight(.bold)).frame(width: 34, height: 34).background(.white.opacity(0.14), in: Circle()) }.accessibilityLabel("Diğer") }
                }
                Scrubber().padding(.top, 14)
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
                }.buttonStyle(Press()).padding(.vertical, 6)
                TempoTon().padding(.top, 4)
                HStack {
                    Button { sound = true } label: { VStack(spacing: 3) { Image(systemName: "slider.vertical.3").font(.title3); Text("Ses masası").font(.caption2) }.frame(width: 84, height: 48) }
                    Spacer(); AirPlay().frame(width: 44, height: 44); Spacer()
                    Button { queue = true } label: { VStack(spacing: 3) { Image(systemName: "list.bullet").font(.title3); Text("Sırada").font(.caption2) }.frame(width: 84, height: 48) }
                }.buttonStyle(Press()).foregroundStyle(.white.opacity(0.85)).padding(.top, 8)
                Spacer(minLength: 4)
            }.padding(.horizontal, 28)
        }
        .foregroundStyle(.white)
        .background { ZStack { Color.bg; if let s = s, let i = Covers.shared.image(s, small: true) { Image(uiImage: i).resizable().scaledToFill().blur(radius: 70, opaque: true).saturation(1.4).opacity(0.6) } else { LinearGradient(colors: [Color(red: 0.36, green: 0.13, blue: 0.2), .bg], startPoint: .top, endPoint: .bottom) }; Color.black.opacity(0.25) }.ignoresSafeArea() }
        .sheet(isPresented: $sound) { SoundView().environmentObject(store).tint(.neon).presentationDetents([.medium, .large]).presentationBackgroundInteraction(.enabled(upThrough: .medium)).preferredColorScheme(.dark) }
        .sheet(isPresented: $queue) { QueueView().environmentObject(store).tint(.neon).presentationDetents([.medium, .large]).preferredColorScheme(.dark) }
        .onAppear { if CommandLine.arguments.contains("-ses") { sound = true } }
    }
    private func side(_ i: String, on: Bool, _ l: String, _ a: @escaping () -> Void) -> some View { Button { Haptic.light(); a() } label: { Image(systemName: i).font(.body.weight(.semibold)).foregroundStyle(on ? Color.neon : .white.opacity(0.6)).frame(width: 44, height: 44) }.accessibilityLabel(l).accessibilityAddTraits(on ? .isSelected : []) }
}
struct Press: ButtonStyle { func makeBody(configuration c: Configuration) -> some View { c.label.contentShape(Rectangle()).scaleEffect(c.isPressed ? 0.86 : 1).opacity(c.isPressed ? 0.6 : 1).animation(.spring(response: 0.25, dampingFraction: 0.6), value: c.isPressed) } }

struct Scrubber: View {
    @EnvironmentObject var store: Store
    @State private var drag: Double?
    var body: some View {
        TimelineView(.periodic(from: .now, by: 0.2)) { _ in
            let d = max(0.1, store.player.duration()), p = drag ?? store.player.pos(), f = min(1, max(0, p / d)), r = max(0.25, store.num("rate", 1))
            VStack(spacing: 5) {
                GeometryReader { g in
                    Canvas { c, sz in
                        let w = store.wave.isEmpty ? [Float](repeating: 0.12, count: 60) : (0..<60).map { store.wave[min(store.wave.count - 1, $0 * store.wave.count / 60)] }
                        let bw = sz.width / CGFloat(w.count)
                        for (i, v) in w.enumerated() { let h = max(3, CGFloat(v) * sz.height), x = CGFloat(i) * bw; c.fill(Path(roundedRect: CGRect(x: x + bw * 0.2, y: (sz.height - h) / 2, width: bw * 0.6, height: h), cornerRadius: bw * 0.3), with: .color(.white.opacity(Double(i) / Double(w.count) < f ? 0.95 : 0.28))) }
                    }.contentShape(Rectangle()).gesture(DragGesture(minimumDistance: 0).onChanged { v in drag = Double(min(1, max(0, v.location.x / g.size.width))) * d }.onEnded { _ in if let x = drag { store.player.seek(x); Haptic.light() }; DispatchQueue.main.asyncAfter(deadline: .now() + 0.25) { drag = nil } })
                }.frame(height: 42)
                HStack { Text(mmss(p / r)); Spacer(); Text("-" + mmss((d - p) / r)) }.font(.caption.monospacedDigit()).foregroundStyle(.white.opacity(0.6))
            }
        }.accessibilityElement().accessibilityLabel("Şarkıda ilerle").accessibilityValue(mmss(store.player.pos())).accessibilityAdjustableAction { store.player.seek(store.player.pos() + ($0 == .increment ? 10 : -10)) }
    }
}

/// Tempo ve ton: çalma ekranının altında her zaman elinin altında
struct TempoTon: View {
    @EnvironmentObject var store: Store
    var body: some View {
        HStack(spacing: 10) {
            cell("Tempo", "%\(Int((store.num("rate", 1) * 100).rounded()))", changed: abs(store.num("rate", 1) - 1) > 0.001, { store.set(["rate": step(store.num("rate", 1), -0.01, 0.5, 1.5)]) }, { store.set(["rate": step(store.num("rate", 1), 0.01, 0.5, 1.5)]) }) { store.set(["rate": 1.0]) }
            cell("Ton", semiText(store.num("semi")), changed: abs(store.num("semi")) > 0.001, { store.set(["semi": step(store.num("semi").rounded(), -1, -12, 12)]) }, { store.set(["semi": step(store.num("semi").rounded(), 1, -12, 12)]) }) { store.set(["semi": 0.0]) }
        }
    }
    private func step(_ v: Double, _ d: Double, _ a: Double, _ b: Double) -> Double { (min(b, max(a, v + d)) * 100).rounded() / 100 }
    private func cell(_ n: String, _ v: String, changed: Bool, _ down: @escaping () -> Void, _ up: @escaping () -> Void, _ reset: @escaping () -> Void) -> some View {
        HStack(spacing: 0) {
            Button { Haptic.tick(); down() } label: { Image(systemName: "minus").frame(width: 42, height: 52) }.buttonRepeatBehavior(.enabled).accessibilityLabel(n + " azalt")
            Button { Haptic.light(); reset() } label: { VStack(spacing: 1) { Text(n).font(.caption2).foregroundStyle(.white.opacity(0.6)); Text(v).font(.callout.weight(.semibold).monospacedDigit()).foregroundStyle(changed ? Color.neon : .white).lineLimit(1).minimumScaleFactor(0.7).contentTransition(.numericText()) }.frame(maxWidth: .infinity, minHeight: 52) }.accessibilityLabel("\(n) \(v), sıfırla")
            Button { Haptic.tick(); up() } label: { Image(systemName: "plus").frame(width: 42, height: 52) }.buttonRepeatBehavior(.enabled).accessibilityLabel(n + " artır")
        }.buttonStyle(.plain).background(.white.opacity(0.1), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
    }
}
func semiText(_ v: Double) -> String { abs(v) < 0.005 ? "0" : (v > 0 ? "+" : "−") + (abs(v - v.rounded()) < 0.005 ? String(Int(abs(v).rounded())) : String(format: "%.2f", abs(v)).replacingOccurrences(of: ".", with: ",")) }

struct SoundView: View {
    @EnvironmentObject var store: Store
    @Environment(\.dismiss) private var dismiss
    private let names = ["31", "62", "125", "250", "500", "1k", "2k", "4k", "8k", "16k"]
    var body: some View {
        NavigationStack {
            Form {
                Section("Modlar") {
                    ScrollView(.horizontal, showsIndicators: false) { HStack(spacing: 8) { ForEach(store.presets) { p in let on = (store.fx["preset"] as? String) == p.id
                        Button { Haptic.light(); store.act("preset", [p.id]) } label: { Text(p.n).font(.subheadline.weight(.medium)).padding(.horizontal, 14).padding(.vertical, 9).background(on ? Color.neon : .white.opacity(0.1), in: Capsule()).foregroundStyle(on ? .white : .primary) }.buttonStyle(.plain).accessibilityAddTraits(on ? .isSelected : []) } }.padding(.horizontal, 16) }.listRowInsets(EdgeInsets(top: 10, leading: 0, bottom: 10, trailing: 0))
                }
                Section { slider("Tempo", "rate", 0.5...1.5, 0.01, 1) { "%\(Int(($0 * 100).rounded()))" }; slider("Ton", "semi", -12...12, 1, 0, semiText)
                    Toggle(isOn: b("autoPitch")) { VStack(alignment: .leading) { Text("Auto Pitch"); Text("Hızla ton da kalkıp iner, plak gibi").font(.caption).foregroundStyle(.secondary) } }
                    Toggle(isOn: b("formant")) { VStack(alignment: .leading) { Text("Doğal vokal"); Text("Ton değişse de sesin rengi aynı kalır").font(.caption).foregroundStyle(.secondary) } }.disabled(store.on("autoPitch"))
                }
                Section { fx("Yankı", "rvbOn") { Picker("Mekân", selection: Binding(get: { store.fx["rvbType"] as? String ?? "gazino" }, set: { store.set(["rvbType": $0]) })) { Text("Oda").tag("oda"); Text("Gazino").tag("gazino"); Text("Hamam").tag("hamam"); Text("Konser").tag("konser") }.pickerStyle(.segmented); pct("Miktar", "rvbMix") }
                    fx("Eko", "echoOn") { pct("Miktar", "echoMix"); pct("Tekrar", "echoFb", 0...0.85) }
                    fx("Eski kaset", "tapeOn") { pct("Titreme", "tapeWow"); pct("Hışırtı", "tapeHiss") }
                    fx("Plak cızırtısı", "vinylOn") { pct("Miktar", "vinyl") }
                    fx("Dolmuş hoparlörü", "radioOn") { EmptyView() }
                    fx("8D ses", "d8On") { slider("Hız", "d8Speed", 0.03...0.5, 0.01, 0.12) { String(format: "%.2f", $0) } }
                    fx("Karaoke", "karaokeOn") { pct("Vokali kıs", "karaoke") }
                }
                Section { Toggle("Ekolayzır", isOn: b("eqOn")); if store.on("eqOn") { HStack(spacing: 0) { ForEach(0..<10, id: \.self) { i in EQBar(i: i, name: names[i]) } }.frame(height: 190); Button("Ekolayzırı sıfırla") { store.set(["eq": [Double](repeating: 0, count: 10), "eqPreset": "flat"]) } } }
                Section { Toggle("Şarkıların sesini eşitle", isOn: b("normOn")); slider("Şarkı geçişi", "xfade", 0...12, 1, 4) { "\(Int($0)) sn" } }
            }
            .navigationTitle("Ses masası").navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Sıfırla") { store.act("preset", ["orijinal"]) } }; ToolbarItem(placement: .confirmationAction) { Button("Bitti") { dismiss() } } }
        }
    }
    private func b(_ k: String) -> Binding<Bool> { Binding(get: { store.on(k) }, set: { Haptic.tick(); store.set([k: $0]) }) }
    @ViewBuilder private func fx<C: View>(_ n: String, _ k: String, @ViewBuilder _ c: () -> C) -> some View { Toggle(n, isOn: b(k)); if store.on(k) { c() } }
    private func pct(_ n: String, _ k: String, _ r: ClosedRange<Double> = 0...1) -> some View { slider(n, k, r, 0.01, 0.3) { "%\(Int(($0 * 100).rounded()))" } }
    private func slider(_ n: String, _ k: String, _ r: ClosedRange<Double>, _ st: Double, _ d: Double, _ f: @escaping (Double) -> String) -> some View {
        VStack(spacing: 4) { HStack { Text(n); Spacer(); Text(f(store.num(k, d))).monospacedDigit().foregroundStyle(.secondary) }
            Slider(value: Binding(get: { min(r.upperBound, max(r.lowerBound, store.num(k, d))) }, set: { v in let x = (v * 100).rounded() / 100; if abs(x - store.num(k, d)) > 0.0001 { Haptic.tick(); store.set([k: x]) } }), in: r, step: st).accessibilityLabel(n) }
    }
}
struct EQBar: View {
    @EnvironmentObject var store: Store
    let i: Int; let name: String
    var body: some View {
        let g = (store.fx["eq"] as? [NSNumber])?.map(\.doubleValue) ?? [], v = i < g.count ? g[i] : 0
        VStack(spacing: 4) {
            Text(v == 0 ? "0" : String(format: "%+.0f", v)).font(.system(size: 10).monospacedDigit()).foregroundStyle(.secondary)
            GeometryReader { geo in let h = geo.size.height, y = (1 - (v + 12) / 24) * h
                ZStack(alignment: .top) { Capsule().fill(.white.opacity(0.12)).frame(width: 5); Capsule().fill(Color.neon).frame(width: 5, height: abs(y - h / 2)).offset(y: min(y, h / 2)); Circle().fill(.white).frame(width: 20, height: 20).offset(y: min(h - 20, max(0, y - 10))) }.frame(maxWidth: .infinity)
                    .contentShape(Rectangle()).gesture(DragGesture(minimumDistance: 0).onChanged { d in let x = min(12, max(-12, ((1 - d.location.y / h) * 24 - 12).rounded())); if x != v { var a = g.count == 10 ? g : [Double](repeating: 0, count: 10); a[i] = x; Haptic.tick(); store.set(["eq": a, "eqPreset": "custom"]) } })
            }
            Text(name).font(.system(size: 10)).foregroundStyle(.secondary)
        }.accessibilityElement().accessibilityLabel("\(name) hertz").accessibilityValue("\(Int(v)) desibel")
    }
}
struct QueueView: View {
    @EnvironmentObject var store: Store
    @Environment(\.dismiss) private var dismiss
    var body: some View {
        NavigationStack {
            List {
                if !store.now.mine.isEmpty { Section("Senin sıran") { ForEach(store.now.mine.compactMap { store.byId[$0] }) { row($0) } } }
                Section("Sırada") { ForEach(store.now.next.compactMap { store.byId[$0] }) { row($0) }; if store.now.next.isEmpty { Text("Sırada şarkı yok").foregroundStyle(.secondary) } }
            }.navigationTitle("Sırada").navigationBarTitleDisplayMode(.inline).toolbar { ToolbarItem(placement: .confirmationAction) { Button("Bitti") { dismiss() } } }
        }
    }
    private func row(_ s: Song) -> some View { Button { store.act("jump", [s.id]); dismiss() } label: { HStack(spacing: 12) { Cover(song: s, radius: 6).frame(width: 42, height: 42); VStack(alignment: .leading) { Text(s.title).lineLimit(1); Text(s.artist).font(.subheadline).foregroundStyle(.secondary).lineLimit(1) }; Spacer() }.contentShape(Rectangle()) }.buttonStyle(.plain) }
}
