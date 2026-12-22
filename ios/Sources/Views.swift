import SwiftUI
import AVKit
import PhotosUI
import UniformTypeIdentifiers

extension Color {
    static let bg = Color(red: 0x13 / 255, green: 0x0B / 255, blue: 0x0F / 255)
    static let neon = Color(red: 1, green: 0x3F / 255, blue: 0x6D / 255)
    static let amber = Color(red: 0xF4 / 255, green: 0xB1 / 255, blue: 0x3E / 255)
}
func mmss(_ t: Double) -> String { let s = max(0, Int(t.isFinite ? t : 0)); return s >= 3600 ? String(format: "%d:%02d:%02d", s / 3600, s / 60 % 60, s % 60) : String(format: "%d:%02d", s / 60, s % 60) }

struct Cover: View {
    @EnvironmentObject var store: Store
    let song: Song?; var small = true; var radius: CGFloat = 8
    var body: some View {
        let _ = store.coverTick
        ZStack {
            if let s = song, let i = Covers.shared.image(s, small: small) { Color.clear.overlay(Image(uiImage: i).resizable().scaledToFill()) }
            else {
                let h = Double(abs((song?.title ?? "x").unicodeScalars.reduce(7) { ($0 &* 31 &+ Int($1.value)) % 997 })) / 997
                LinearGradient(colors: [Color(hue: 0.88 + h * 0.2 - (0.88 + h * 0.2 >= 1 ? 1 : 0), saturation: 0.55, brightness: 0.55), Color(hue: 0.93, saturation: 0.5, brightness: 0.2)], startPoint: .topLeading, endPoint: .bottomTrailing)
                GeometryReader { g in Image(systemName: "music.note").font(.system(size: g.size.width * 0.38, weight: .medium)).foregroundStyle(.white.opacity(0.75)).frame(maxWidth: .infinity, maxHeight: .infinity) }
            }
        }.clipShape(RoundedRectangle(cornerRadius: radius, style: .continuous)).accessibilityHidden(true)
    }
}

// MARK: kök
struct RootView: View {
    @EnvironmentObject var store: Store
    var body: some View {
        let sel = Binding(get: { store.tab }, set: { t in store.tab = t; if t.web { store.act("view", [t.rawValue]) } })
        TabView(selection: sel) {
            LibraryView().bar(store).tabItem { Label("Arşiv", systemImage: "music.note.list") }.tag(AppTab.lib)
            ListsView().bar(store).tabItem { Label("Listeler", systemImage: "square.stack.fill") }.tag(AppTab.lists)
            WebTab(tab: .sb).ignoresSafeArea().bar(store).tabItem { Label("S-Bahn", systemImage: "tram.fill") }.tag(AppTab.sb)
            WebTab(tab: .pool).ignoresSafeArea().toolbar(store.now.full ? .hidden : .visible, for: .tabBar).tabItem { Label("Oyunlar", systemImage: "gamecontroller.fill") }.tag(AppTab.pool)
            WebTab(tab: .acct).ignoresSafeArea().bar(store).tabItem { Label("Ben", systemImage: "person.fill") }.tag(AppTab.acct)
        }
        .accessory(store)
        .tint(.neon)
        .sheet(isPresented: $store.showPlayer) { PlayerView().environmentObject(store).tint(.neon).presentationDragIndicator(.visible).presentationCornerRadius(38).preferredColorScheme(.dark) }
        .sheet(item: $store.editing) { EditView(song: $0).environmentObject(store).tint(.neon).preferredColorScheme(.dark) }
        .overlay(alignment: .top) { ToastView() }
        .preferredColorScheme(.dark)
    }
}
struct ToastView: View {
    @EnvironmentObject var store: Store
    var body: some View {
        if let t = store.toast { Text(t).font(.subheadline.weight(.medium)).multilineTextAlignment(.center).padding(.horizontal, 18).padding(.vertical, 11).background(.regularMaterial, in: Capsule()).padding(.horizontal, 24).padding(.top, 6).transition(.move(edge: .top).combined(with: .opacity)).allowsHitTesting(false) }
    }
}
extension View {
    @ViewBuilder func accessory(_ s: Store) -> some View {
        if #available(iOS 26.1, *) { self.tabBarMinimizeBehavior(.onScrollDown).tabViewBottomAccessory(isEnabled: s.current != nil && !(s.tab == .pool && s.now.full)) { MiniPlayer(glass: true) } } else { self }
    }
    @ViewBuilder func bar(_ s: Store) -> some View {
        if #available(iOS 26.1, *) { self } else { self.safeAreaInset(edge: .bottom) { if s.current != nil { MiniPlayer(glass: false).background(.regularMaterial, in: RoundedRectangle(cornerRadius: 14, style: .continuous)).padding(.horizontal, 8).padding(.bottom, 6) } } }
    }
}
struct MiniPlayer: View {
    @EnvironmentObject var store: Store
    let glass: Bool
    var body: some View {
        HStack(spacing: 12) {
            Cover(song: store.current, radius: 6).frame(width: glass ? 32 : 42, height: glass ? 32 : 42)
            VStack(alignment: .leading, spacing: 1) {
                Text(store.current?.title ?? "").font(.subheadline.weight(.semibold)).lineLimit(1)
                Text(store.now.radio ? "Gönül FM" : store.current?.artist ?? "").font(.caption).foregroundStyle(.secondary).lineLimit(1)
            }
            Spacer(minLength: 4)
            Button { store.toggle() } label: { Image(systemName: store.playing ? "pause.fill" : "play.fill").font(.title3).frame(width: 40, height: 40).contentTransition(.symbolEffect(.replace)) }.accessibilityLabel(store.playing ? "Duraklat" : "Çal")
            Button { store.step(1) } label: { Image(systemName: "forward.fill").font(.body).frame(width: 40, height: 40) }.accessibilityLabel("Sonraki")
        }.buttonStyle(.plain).padding(.horizontal, glass ? 14 : 8).padding(.vertical, glass ? 0 : 7).contentShape(Rectangle()).onTapGesture { store.showPlayer = true }
    }
}

// MARK: arşiv
struct SongRow: View {
    @EnvironmentObject var store: Store
    let song: Song; let queue: () -> [String]
    var body: some View {
        Button { store.play(song.id, queue()) } label: {
            HStack(spacing: 12) {
                Cover(song: song, radius: 7).frame(width: 50, height: 50)
                VStack(alignment: .leading, spacing: 2) {
                    Text(song.title).foregroundStyle(store.current?.id == song.id ? Color.neon : .primary).lineLimit(1)
                    Text(song.artist.isEmpty ? "Bilinmeyen sanatçı" : song.artist).font(.subheadline).foregroundStyle(.secondary).lineLimit(1)
                }
                Spacer(minLength: 0)
                if store.now.loading == song.id { ProgressView() }
                else if store.current?.id == song.id { Image(systemName: "waveform").foregroundStyle(Color.neon).symbolEffect(.variableColor.iterative, isActive: store.playing) }
            }.contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .swipeActions(edge: .leading) { Button { Haptic.light(); store.act("playNext", [song.id]) } label: { Label("Sonra çal", systemImage: "text.line.first.and.arrowtriangle.forward") }.tint(.indigo) }
        .contextMenu { SongMenu(song: song) }
    }
}
struct SongMenu: View {
    @EnvironmentObject var store: Store
    let song: Song
    var body: some View {
        Button { store.act("playNext", [song.id]) } label: { Label("Sonra çal", systemImage: "text.line.first.and.arrowtriangle.forward") }
        Button { store.act("addQueue", [song.id]) } label: { Label("Sıraya ekle", systemImage: "text.append") }
        Button { store.showPlayer = false; DispatchQueue.main.asyncAfter(deadline: .now() + 0.45) { store.editing = song } } label: { Label("Bilgileri düzenle", systemImage: "pencil") }
        Button { store.act("skin", [song.id]) } label: { Label("Kaseti süsle", systemImage: "paintbrush") }
        Button { store.act("export", [song.id]) } label: { Label("Dışa aktar", systemImage: "square.and.arrow.up") }
    }
}
struct LibraryView: View {
    @EnvironmentObject var store: Store
    @State private var q = ""
    @State private var picking = false
    @State private var del: Song?
    @AppStorage("sirala") private var sort = "added"
    @State private var pos = ScrollPos()
    private var shown: [Song] {
        let tr = Locale(identifier: "tr_TR"), n = q.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: tr)
        var l = n.isEmpty ? store.songs : store.songs.filter { ($0.title + " " + $0.artist + " " + $0.album).folding(options: [.diacriticInsensitive, .caseInsensitive], locale: tr).contains(n) }
        switch sort {
        case "title": l.sort { $0.title.compare($1.title, locale: tr) == .orderedAscending }
        case "artist": l.sort { ($0.artist + $0.title).compare($1.artist + $1.title, locale: tr) == .orderedAscending }
        case "plays": l.sort { $0.plays > $1.plays }
        default: l.sort { $0.added > $1.added }
        }
        return l
    }
    var body: some View {
        NavigationStack {
            let list = shown
            List {
                if q.isEmpty {
                    if store.sceneOn && !store.songs.isEmpty { SceneLabel().frame(maxWidth: .infinity, minHeight: SceneHeader.space, alignment: .bottomLeading).listRowSeparator(.hidden).listRowBackground(Color.clear).listRowInsets(EdgeInsets(top: 0, leading: 16, bottom: 8, trailing: 16)) }
                    if !store.songs.isEmpty {
                        HStack(spacing: 12) {
                            big("Çal", "play.fill") { if let f = list.first { store.act("shuffle", [false]); store.play(f.id, list.map(\.id)) } }
                            big("Karışık", "shuffle") { if let f = list.randomElement() { store.act("shuffle", [true]); store.play(f.id, list.map(\.id)) } }
                        }.listRowSeparator(.hidden).listRowBackground(Color.clear).listRowInsets(EdgeInsets(top: 4, leading: 16, bottom: 8, trailing: 16))
                    }
                    Button { store.act("radio") } label: {
                        HStack(spacing: 12) {
                            Image(systemName: "radio.fill").font(.title3).foregroundStyle(Color.amber).frame(width: 50, height: 50).background(Color.amber.opacity(0.15), in: RoundedRectangle(cornerRadius: 7))
                            VStack(alignment: .leading, spacing: 2) { Text("Gönül FM"); Text(store.now.radio ? store.now.radioText : "Kendi arabesk radyon").font(.subheadline).foregroundStyle(.secondary).lineLimit(1) }
                            Spacer(); Image(systemName: "chevron.right").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary)
                        }.contentShape(Rectangle())
                    }.buttonStyle(.plain).listRowBackground(Color.clear)
                }
                ForEach(list) { s in
                    SongRow(song: s) { list.map(\.id) }.listRowBackground(Color.clear)
                        .swipeActions(edge: .trailing, allowsFullSwipe: false) {
                            Button { del = s } label: { Label("Sil", systemImage: "trash") }.tint(.red)
                            Button { store.editing = s } label: { Label("Düzenle", systemImage: "pencil") }.tint(.gray)
                        }
                }
                if !store.songs.isEmpty && q.isEmpty { Text("\(store.songs.count) şarkı").font(.footnote).foregroundStyle(.secondary).frame(maxWidth: .infinity).listRowSeparator(.hidden).listRowBackground(Color.clear) }
            }
            .listStyle(.plain).scrollContentBackground(.hidden).follow(pos)
            .background { ZStack(alignment: .top) { Color.bg; SceneHeader(pos: pos, dim: !q.isEmpty) }.ignoresSafeArea() }
            .overlay {
                if store.songs.isEmpty { if store.ready { ContentUnavailableView { Label("Arşivin boş", systemImage: "music.note") } description: { Text("Dosyalar'dan şarkı ekle ya da Ben sekmesinden yedeğini geri yükle.") } actions: { Button("Şarkı ekle") { picking = true }.buttonStyle(.borderedProminent) } } else { ProgressView() } }
                else if list.isEmpty { ContentUnavailableView.search(text: q) }
            }
            .navigationTitle("Arşiv")
            .searchable(text: $q, prompt: "Şarkı ya da sanatçı")
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) { Menu { Picker("Sırala", selection: $sort) { Text("Son eklenen").tag("added"); Text("Şarkı adı").tag("title"); Text("Sanatçı").tag("artist"); Text("En çok dinlenen").tag("plays") } } label: { Image(systemName: "arrow.up.arrow.down") }.accessibilityLabel("Sırala") }
                ToolbarItem(placement: .topBarTrailing) { Button { picking = true } label: { Image(systemName: "plus") }.accessibilityLabel("Şarkı ekle") }
            }
            .fileImporter(isPresented: $picking, allowedContentTypes: [.audio], allowsMultipleSelection: true) { r in if case .success(let u) = r { Importer.add(u) } }
            .confirmationDialog("“\(del?.title ?? "")” silinsin mi?", isPresented: Binding(get: { del != nil }, set: { if !$0 { del = nil } }), titleVisibility: .visible) { Button("Şarkıyı sil", role: .destructive) { if let d = del { store.act("delete", [d.id]) }; del = nil } }
        }
    }
    private func big(_ t: String, _ i: String, _ a: @escaping () -> Void) -> some View { Button(action: a) { Label(t, systemImage: i).font(.body.weight(.semibold)).frame(maxWidth: .infinity).padding(.vertical, 12).background(.white.opacity(0.1), in: RoundedRectangle(cornerRadius: 12, style: .continuous)) }.buttonStyle(.plain).foregroundStyle(Color.neon) }
}
enum Importer {     // dosyayı parça parça web arşivine aktarır
    static func add(_ urls: [URL]) {
        Store.shared.say(urls.count == 1 ? "Şarkı ekleniyor…" : "\(urls.count) şarkı ekleniyor…")
        DispatchQueue.global(qos: .userInitiated).async {
            for u in urls {
                let ok = u.startAccessingSecurityScopedResource(); defer { if ok { u.stopAccessingSecurityScopedResource() } }
                guard let h = try? FileHandle(forReadingFrom: u) else { continue }
                let id = UUID().uuidString; let mime = UTType(filenameExtension: u.pathExtension)?.preferredMIMEType ?? "audio/mpeg"
                while let d = try? h.read(upToCount: 1_500_000), !d.isEmpty { let b = d.base64EncodedString(); DispatchQueue.main.sync { Store.shared.act("chunk", [id, b]) } }
                try? h.close(); DispatchQueue.main.sync { Store.shared.act("chunkEnd", [id, u.lastPathComponent, mime]) }
            }
        }
    }
}

// MARK: listeler
struct ListsView: View {
    @EnvironmentObject var store: Store
    @State private var pos = ScrollPos()
    var body: some View {
        NavigationStack {
            ScrollView {
                if store.sceneOn && !store.lists.isEmpty { SceneLabel().frame(maxWidth: .infinity, minHeight: SceneHeader.space, alignment: .bottomLeading).padding(.horizontal, 16) }
                LazyVGrid(columns: [GridItem(.flexible(), spacing: 16), GridItem(.flexible(), spacing: 16)], spacing: 20) {
                    ForEach(store.lists) { l in NavigationLink(value: l.id) { VStack(alignment: .leading, spacing: 6) { ListArt(list: l).aspectRatio(1, contentMode: .fit); Text(l.name).font(.subheadline.weight(.medium)).lineLimit(1); Text("\(l.rows.filter { $0.id != nil }.count)/\(l.rows.count) şarkı").font(.caption).foregroundStyle(.secondary) } }.buttonStyle(.plain) }
                }.padding(16)
            }
            .follow(pos).background { ZStack(alignment: .top) { Color.bg; SceneHeader(pos: pos) }.ignoresSafeArea() }
            .overlay { if store.lists.isEmpty { ContentUnavailableView { Label("Liste yok", systemImage: "square.stack") } description: { Text("Spotify listelerini buraya aktarabilirsin.") } actions: { Button("Spotify'dan aktar") { store.act("spotify") }.buttonStyle(.borderedProminent) } } }
            .navigationTitle("Listeler")
            .navigationDestination(for: String.self) { ListDetail(id: $0) }
            .toolbar { ToolbarItem(placement: .topBarTrailing) { Button { store.act("spotify") } label: { Image(systemName: "square.and.arrow.down") }.accessibilityLabel("Spotify'dan aktar") } }
        }
    }
}
struct ListArt: View {
    @EnvironmentObject var store: Store
    let list: SongList
    var body: some View {
        Group { if let u = URL(string: list.image), u.scheme == "https" { Color.clear.overlay(AsyncImage(url: u) { $0.resizable().scaledToFill() } placeholder: { Color.white.opacity(0.06) }) } else { Cover(song: list.rows.lazy.compactMap { $0.id.flatMap { store.byId[$0] } }.first, small: false, radius: 0) } }
            .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
    }
}
struct ListDetail: View {
    @EnvironmentObject var store: Store
    @Environment(\.dismiss) private var dismiss
    let id: String
    @State private var ask = false
    var body: some View {
        let l = store.lists.first { $0.id == id }, ids = l?.rows.compactMap(\.id) ?? []
        List {
            if let l = l {
                VStack(spacing: 14) {
                    ListArt(list: l).frame(width: 210, height: 210).shadow(color: .black.opacity(0.5), radius: 20, y: 10)
                    Text(l.name).font(.title2.bold()).multilineTextAlignment(.center)
                    HStack(spacing: 12) {
                        Button { if let f = ids.first { store.act("shuffle", [false]); store.play(f, ids) } } label: { Label("Çal", systemImage: "play.fill").frame(maxWidth: .infinity).padding(.vertical, 5) }
                        Button { if let f = ids.randomElement() { store.act("shuffle", [true]); store.play(f, ids) } } label: { Label("Karışık", systemImage: "shuffle").frame(maxWidth: .infinity).padding(.vertical, 5) }
                    }.buttonStyle(.bordered).disabled(ids.isEmpty)
                }.frame(maxWidth: .infinity).listRowSeparator(.hidden).listRowBackground(Color.clear)
                ForEach(Array(l.rows.enumerated()), id: \.offset) { i, r in
                    if let s = r.id.flatMap({ store.byId[$0] }) { SongRow(song: s) { ids }.listRowBackground(Color.clear) }
                    else { Button { store.act("spPlay", [l.id, i]) } label: { HStack { VStack(alignment: .leading, spacing: 2) { Text(r.t).lineLimit(1); Text(r.a + " · dosyası yok, Spotify'da açılır").font(.subheadline).lineLimit(1) }; Spacer(); Image(systemName: "arrow.up.right") }.foregroundStyle(.secondary).contentShape(Rectangle()) }.buttonStyle(.plain).listRowBackground(Color.clear) }
                }
            }
        }
        .listStyle(.plain).scrollContentBackground(.hidden).background(Color.bg).navigationBarTitleDisplayMode(.inline)
        .toolbar { ToolbarItem(placement: .topBarTrailing) { Button { ask = true } label: { Image(systemName: "trash") }.accessibilityLabel("Listeyi sil") } }
        .confirmationDialog("Liste silinsin mi? Şarkıların arşivde kalır.", isPresented: $ask, titleVisibility: .visible) { Button("Listeyi sil", role: .destructive) { store.act("delList", [id]); dismiss() } }
    }
}

// MARK: düzenleme
struct EditView: View {
    @EnvironmentObject var store: Store
    @Environment(\.dismiss) private var dismiss
    let song: Song
    @State private var t = ""
    @State private var a = ""
    @State private var al = ""
    @State private var y = ""
    @State private var pick: PhotosPickerItem?
    @State private var img: UIImage?
    var body: some View {
        NavigationStack {
            Form {
                Section { PhotosPicker(selection: $pick, matching: .images) { VStack(spacing: 10) { Group { if let i = img { Image(uiImage: i).resizable().scaledToFill().clipShape(RoundedRectangle(cornerRadius: 14)) } else { Cover(song: song, small: false, radius: 14) } }.frame(width: 160, height: 160); Text("Kapağı değiştir").font(.subheadline) }.frame(maxWidth: .infinity) } }.listRowBackground(Color.clear)
                Section { row("Şarkı", $t); row("Sanatçı", $a); row("Albüm", $al); row("Yıl", $y).keyboardType(.numberPad) }
                Section { Button("Spotify'dan bul ve doldur") { dismiss(); store.act("webEdit", [song.id]) } }
            }
            .navigationTitle("Düzenle").navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Vazgeç") { dismiss() } }
                ToolbarItem(placement: .confirmationAction) { Button("Kaydet") { let d = img?.jpegData(compressionQuality: 0.86)?.base64EncodedString() ?? ""; store.act("edit", [song.id, ["title": t, "artist": a, "album": al, "year": y], d]); dismiss() }.disabled(t.isEmpty) }
            }
        }
        .onAppear { t = song.title; a = song.artist; al = song.album; y = song.year }
        .onChange(of: pick) { _, p in Task { if let d = try? await p?.loadTransferable(type: Data.self), let i = UIImage(data: d) { let s = min(i.size.width, i.size.height); let f = UIGraphicsImageRendererFormat(); f.scale = 1; let o = UIGraphicsImageRenderer(size: CGSize(width: 600, height: 600), format: f).image { _ in let k = 600 / s; i.draw(in: CGRect(x: (600 - i.size.width * k) / 2, y: (600 - i.size.height * k) / 2, width: i.size.width * k, height: i.size.height * k)) }; await MainActor.run { img = o } } } }
    }
    private func row(_ l: String, _ b: Binding<String>) -> some View { LabeledContent(l) { TextField(l, text: b).multilineTextAlignment(.trailing) } }
}

// MARK: web sekmeleri
struct WebTab: UIViewRepresentable {
    let tab: AppTab
    func makeUIView(context: Context) -> WebSlot { WebSlot(tab) }
    func updateUIView(_ v: WebSlot, context: Context) {}
}
extension WebTab { }
final class WebSlot: UIView {
    let tab: AppTab
    init(_ t: AppTab) { tab = t; super.init(frame: .zero); backgroundColor = UIColor(Color.bg); NotificationCenter.default.addObserver(self, selector: #selector(place), name: .webPlace, object: nil) }
    required init?(coder: NSCoder) { fatalError() }
    override func didMoveToWindow() { super.didMoveToWindow(); place() }
    @objc func place() { guard window != nil, Store.shared.tab == tab, let w = RootVC.web, !RootVC.raised else { return }; if w.superview !== self { w.frame = bounds; w.autoresizingMask = [.flexibleWidth, .flexibleHeight]; addSubview(w) } }
}
extension Notification.Name { static let webPlace = Notification.Name("webPlace") }
