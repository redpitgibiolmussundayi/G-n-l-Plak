import SwiftUI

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
