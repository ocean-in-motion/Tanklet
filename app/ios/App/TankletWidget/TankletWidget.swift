import WidgetKit
import CoreImage
import SwiftUI

// Tanklet Home Screen widgets: small, medium and large.
// The game saves widget.json, room.png and tank.png into the shared App Group.
// The widget redraws on its own every 20 minutes: the tank moves to a new
// spot and Gas and Rest drain on the same clock as the game.

private let appGroup = "group.app.tanklet"

// MARK: - Data from the game

struct TankData: Codable {
    var tag: String
    var accent: String
    var gas: Double
    var rest: Double
    var cond: Double
    var sleep: Bool
    var t: Double          // when the needs were saved, in ms since 1970

    static let sample = TankData(tag: "Tanklet", accent: "#ff2d95", gas: 85, rest: 60, cond: 30, sleep: false,
                                 t: Date().timeIntervalSince1970 * 1000)

    /// Needs at a given time, using the game's own drain: Gas -2%/h, Rest -4%/h (+240%/h asleep).
    func needs(at date: Date) -> (gas: Double, rest: Double, cond: Double) {
        let hours = max(0, (date.timeIntervalSince1970 * 1000 - t) / 3_600_000)
        let g = max(0, gas - hours * 2)
        let r = sleep ? min(100, rest + hours * 240) : max(0, rest - hours * 4)
        return (g, r, cond)
    }
}

struct TankEntry: TimelineEntry {
    let date: Date
    let data: TankData
    let room: UIImage?
    let tank: UIImage?
    let spot: Int
}

private func loadSaved() -> (TankData, UIImage?, UIImage?) {
    guard let dir = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: appGroup) else {
        return (.sample, nil, nil)
    }
    let data = (try? Data(contentsOf: dir.appendingPathComponent("widget.json")))
        .flatMap { try? JSONDecoder().decode(TankData.self, from: $0) } ?? .sample
    let room = UIImage(contentsOfFile: dir.appendingPathComponent("room.png").path)
    let tank = UIImage(contentsOfFile: dir.appendingPathComponent("tank.png").path)
    return (data, room, tank)
}

// MARK: - Timeline

struct TankProvider: TimelineProvider {
    func placeholder(in context: Context) -> TankEntry {
        TankEntry(date: Date(), data: .sample, room: nil, tank: nil, spot: 0)
    }

    func getSnapshot(in context: Context, completion: @escaping (TankEntry) -> Void) {
        let (d, room, tank) = loadSaved()
        completion(TankEntry(date: Date(), data: d, room: room, tank: tank, spot: 0))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<TankEntry>) -> Void) {
        let (d, room, tank) = loadSaved()
        let now = Date()
        let start = Int(now.timeIntervalSince1970 / 1200)   // changes every 20 minutes
        var entries: [TankEntry] = []
        for i in 0..<18 {                                     // the next 6 hours
            let date = now.addingTimeInterval(Double(i) * 1200)
            entries.append(TankEntry(date: date, data: d, room: room, tank: tank, spot: (start + i) % Spot.all.count))
        }
        completion(Timeline(entries: entries, policy: .atEnd))
    }
}

// MARK: - Room layout (in room pixels; the room image is 92 x 43)

struct Spot {
    let x: CGFloat, y: CGFloat, turn: Double
    static let all: [Spot] = [
        Spot(x: 38, y: 25, turn: 0),     // middle
        Spot(x: 8, y: 28, turn: 0),      // left
        Spot(x: 68, y: 23, turn: 180),   // right, facing left
        Spot(x: 40, y: 17, turn: -90)    // by the wall, facing up
    ]
    static let sleeping = Spot(x: 38, y: 25, turn: 0)
}

private let roomW: CGFloat = 92, roomH: CGFloat = 43, tankW: CGFloat = 16, tankH: CGFloat = 14

extension Color {
    init(hex: String) {
        var v: UInt64 = 0
        Scanner(string: hex.replacingOccurrences(of: "#", with: "")).scanHexInt64(&v)
        self.init(red: Double((v >> 16) & 255) / 255, green: Double((v >> 8) & 255) / 255, blue: Double(v & 255) / 255)
    }
    func mixed(with other: UIColor, _ t: CGFloat) -> Color {
        var r: CGFloat = 0, g: CGFloat = 0, b: CGFloat = 0, a: CGFloat = 0
        var r2: CGFloat = 0, g2: CGFloat = 0, b2: CGFloat = 0, a2: CGFloat = 0
        UIColor(self).getRed(&r, green: &g, blue: &b, alpha: &a)
        other.getRed(&r2, green: &g2, blue: &b2, alpha: &a2)
        return Color(red: r + (r2 - r) * t, green: g + (g2 - g) * t, blue: b + (b2 - b) * t)
    }
}

private let ink = Color(hex: "#081114")

extension Image {
    /// Pictures take on the Home Screen tint like the app icons do (iOS 18+); full color otherwise.
    @ViewBuilder func keepColor() -> some View {
        if #available(iOS 18.0, *) {
            self.widgetAccentedRenderingMode(.accentedDesaturated)
        } else {
            self
        }
    }
}

extension UIImage {
    /// Tinted Home Screens show dark colors as see-through, so the treads vanished.
    /// This lifts dark colors toward gray only where the picture is solid (R' = 0.6R + 0.4A), so transparent edges stay transparent.
    func liftedDarks() -> UIImage {
        guard let ci = CIImage(image: self), let f = CIFilter(name: "CIColorMatrix") else { return self }
        f.setValue(ci, forKey: kCIInputImageKey)
        f.setValue(CIVector(x: 0.6, y: 0, z: 0, w: 0.4), forKey: "inputRVector")
        f.setValue(CIVector(x: 0, y: 0.6, z: 0, w: 0.4), forKey: "inputGVector")
        f.setValue(CIVector(x: 0, y: 0, z: 0.6, w: 0.4), forKey: "inputBVector")
        f.setValue(CIVector(x: 0, y: 0, z: 0, w: 1), forKey: "inputAVector")
        guard let out = f.outputImage, let cg = CIContext().createCGImage(out, from: ci.extent) else { return self }
        return UIImage(cgImage: cg, scale: scale, orientation: imageOrientation)
    }
}

extension WidgetRenderingMode {
    /// Tinted or clear Home Screen: iOS paints everything in one color, keeping only transparency.
    var isTinted: Bool { self != .fullColor }
}

/// The pixel font if it was added to the widget, otherwise a bold monospaced font.
private func pixelFont(_ size: CGFloat) -> Font {
    UIFont(name: "PressStart2P-Regular", size: size) != nil
        ? .custom("PressStart2P-Regular", size: size)
        : .system(size: size * 1.15, weight: .heavy, design: .monospaced)
}

// MARK: - Pieces

struct RoomView: View {
    @Environment(\.widgetRenderingMode) var mode
    let entry: TankEntry
    var body: some View {
        GeometryReader { geo in
            let s = geo.size.width / roomW
            ZStack(alignment: .topLeading) {
                if let room = entry.room {
                    // tinted Home Screen: the room fades back so the tank doesn't blend into the floor
                    Image(uiImage: room).interpolation(.none).resizable().keepColor()
                        .frame(width: geo.size.width, height: geo.size.height)
                        .opacity(mode.isTinted ? 0.32 : 1)
                } else {
                    VStack(spacing: 0) {
                        Color(hex: "#7a3b2e").frame(height: geo.size.height / 3)
                        Color(hex: "#5b6266")
                    }
                }
                let spot = entry.data.sleep ? Spot.sleeping : Spot.all[entry.spot]
                TankSprite(image: entry.tank, accent: Color(hex: entry.data.accent))
                    .frame(width: tankW * s, height: tankH * s)
                    .shadow(color: .black.opacity(mode.isTinted ? 0.7 : 0), radius: 1.5 * s)
                    .rotationEffect(.degrees(spot.turn))
                    .offset(x: spot.x * s, y: spot.y * s)
                if entry.data.sleep {
                    Text("z z").font(pixelFont(6 * s / 2)).foregroundStyle(.white)
                        .offset(x: (spot.x + 15) * s, y: (spot.y - 7) * s)
                }
            }
        }
    }
}

struct TankSprite: View {
    @Environment(\.widgetRenderingMode) var mode
    let image: UIImage?
    let accent: Color
    var body: some View {
        if let image {
            Image(uiImage: mode.isTinted ? image.liftedDarks() : image).interpolation(.none).resizable().keepColor()
        } else {
            ZStack {
                Rectangle().fill(Color(hex: "#2a2a30"))
                Rectangle().fill(accent).padding(.vertical, 3)
            }
        }
    }
}

struct NameBadge: View {
    @Environment(\.widgetRenderingMode) var mode
    let data: TankData
    let scale: CGFloat
    var body: some View {
        VStack(spacing: 4 * scale) {
            Text("TANKLET").font(pixelFont(6 * scale)).foregroundStyle(Color(hex: data.accent)).widgetAccentable()
            Text(data.tag).font(pixelFont(9 * scale)).foregroundStyle(.white)
                .lineLimit(1).minimumScaleFactor(0.5)
        }
        .padding(.horizontal, 8 * scale).padding(.vertical, 6 * scale)
        .background(RoundedRectangle(cornerRadius: 8 * scale).fill(mode.isTinted ? Color.white.opacity(0.12) : ink.opacity(0.8)))
        .overlay(RoundedRectangle(cornerRadius: 8 * scale).stroke(mode.isTinted ? Color.white.opacity(0.35) : .black, lineWidth: 1.5 * scale))
    }
}

/// A Minecraft-style XP bar: black outline, ten notches, lighter top edge, darker bottom edge.
struct XPBar: View {
    @Environment(\.widgetRenderingMode) var mode
    let label: String
    let value: Double
    let accent: Color
    var body: some View {
        VStack(alignment: .leading, spacing: 5) {
            HStack {
                Text(label).foregroundStyle(Color(hex: "#c9d4d8"))
                Spacer()
                Text("\(Int(value.rounded()))%").foregroundStyle(accent).widgetAccentable()
            }
            .font(pixelFont(7.5))
            GeometryReader { g in
                let u = g.size.width / 182          // one bar pixel
                let fill = 180 * u * CGFloat(min(100, max(0, value)) / 100)
                if mode.isTinted {
                    ZStack(alignment: .leading) {
                        Rectangle().fill(Color.white.opacity(0.22))
                        Rectangle().fill(Color.white).frame(width: fill + 2 * u).widgetAccentable()
                    }
                } else {
                ZStack(alignment: .topLeading) {
                    Rectangle().fill(.black)
                    Rectangle().fill(Color(hex: "#2d2d2d")).frame(width: 180 * u, height: 4 * u).offset(x: u, y: u)
                    Rectangle().fill(accent).frame(width: fill, height: 4 * u).offset(x: u, y: u)
                    Rectangle().fill(accent.mixed(with: .white, 0.45)).frame(width: fill, height: u).offset(x: u, y: u)
                    Rectangle().fill(accent.mixed(with: .black, 0.35)).frame(width: fill, height: u).offset(x: u, y: 4 * u)
                    ForEach(1..<10, id: \.self) { k in
                        Rectangle().fill(.black.opacity(0.45)).frame(width: u, height: 4 * u)
                            .offset(x: (1 + 18 * CGFloat(k)) * u, y: u)
                    }
                }
                }
            }
            .aspectRatio(182 / 6, contentMode: .fit)
        }
    }
}

// MARK: - The three sizes

struct TankletWidgetView: View {
    @Environment(\.widgetFamily) var family
    let entry: TankEntry

    var body: some View {
        switch family {
        case .systemSmall: small
        case .systemLarge: large
        default: medium
        }
    }

    var small: some View {
        VStack(spacing: 8) {
            Text(entry.data.tag).font(pixelFont(11)).foregroundStyle(.white)
                .lineLimit(1).minimumScaleFactor(0.5)
            TankSprite(image: entry.tank, accent: Color(hex: entry.data.accent))
                .frame(width: 96, height: 84)
            Text("TANKLET").font(pixelFont(6)).foregroundStyle(Color(hex: entry.data.accent))
        }
        .padding(10)
        .widgetBackground(ink)
    }

    var medium: some View {
        GeometryReader { geo in
            ZStack(alignment: .topLeading) {
                RoomView(entry: entry)
                NameBadge(data: entry.data, scale: geo.size.width / 364).padding(.leading, 14).padding(.top, 11)
            }
        }
        .widgetBackground(ink)
    }

    var large: some View {
        let n = entry.data.needs(at: entry.date)
        let accent = Color(hex: entry.data.accent)
        return GeometryReader { geo in
            VStack(spacing: 0) {
                ZStack(alignment: .topLeading) {
                    RoomView(entry: entry)
                    NameBadge(data: entry.data, scale: geo.size.width / 364).padding(.leading, 14).padding(.top, 11)
                }
                .frame(height: geo.size.width * roomH / roomW)
                Rectangle().fill(Color(hex: "#2b4750").opacity(0.6)).frame(height: 2)
                VStack(spacing: 16) {
                    XPBar(label: "Gas", value: n.gas, accent: accent)
                    XPBar(label: "Rest", value: n.rest, accent: accent)
                    XPBar(label: "Condition", value: n.cond, accent: accent)
                }
                .padding(.horizontal, 22)
                .frame(maxHeight: .infinity)
            }
        }
        .widgetBackground(ink)
    }
}

extension View {
    @ViewBuilder func widgetBackground(_ color: Color) -> some View {
        if #available(iOS 17.0, *) {
            containerBackground(for: .widget) { color }
        } else {
            background(color)
        }
    }
}

@main
struct TankletWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "TankletWidget", provider: TankProvider()) { entry in
            TankletWidgetView(entry: entry)
        }
        .configurationDisplayName("Tanklet")
        .description("Your tank in its garage, with Gas, Rest and Condition.")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
        .contentMarginsDisabled()
    }
}
