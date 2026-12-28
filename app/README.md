# Tanklet app (iPhone and Android)

This folder is the App Store and Google Play version of Tanklet, with the Home Screen widgets.

- The app opens the live game at https://tanklet.app, so every game update you release reaches the app without a new app version.
- App ID (bundle ID): `app.tanklet`. Change it in `capacitor.config.json` before your first upload if you want a different one: it can't change after the app is in the stores.
- The game sends the widget the player's name, skin color, Gas, Rest, Condition and pixel art of their tank, floor and wall. The widgets redraw on their own every 20 to 30 minutes: the tank moves to a new spot and Gas and Rest drain on the game's own clock.

## First time on your MacBook

1. Install **Xcode** from the Mac App Store, and **Node.js 24** from nodejs.org.
2. Open Terminal and run:
   ```
   git clone https://github.com/ocean-in-motion/Tanklet.git
   cd Tanklet/app
   npm install
   npx cap sync
   ```

## iPhone

1. In Finder, open `Tanklet/app/ios/App/App.xcodeproj` (Xcode opens).
2. Click **App** in the left list, then the **App** target, then **Signing & Capabilities**:
   - Team: **OIM COLLECTIVE LLC**. Bundle Identifier: `app.tanklet`.
   - Click **+ Capability**, add **App Groups**, then click **+** and type `group.app.tanklet`.
3. Add the widget: **File › New › Target…**, pick **Widget Extension**, click Next.
   - Product Name: `TankletWidget`. Untick **Include Live Activity**, **Include Control** and **Include Configuration App Intent**. Click Finish, then **Activate** if asked.
4. In the new **TankletWidget** folder in the left list, select every file Xcode made except `Info.plist` and `Assets.xcassets`, press Delete, and choose **Move to Trash**.
5. From Finder, drag `Tanklet/app/ios/TankletWidget/TankletWidget.swift` and `PressStart2P-Regular.ttf` into that folder in Xcode. In the box that opens, tick **only TankletWidget** under Targets, then Finish.
6. Click the **TankletWidget** target:
   - **General**: set Minimum Deployments to **iOS 17.0**.
   - **Signing & Capabilities**: Team **OIM COLLECTIVE LLC**, then **+ Capability › App Groups**, tick `group.app.tanklet`.
   - **Info**: hover any row, click **+**, choose **Fonts provided by application**, open it and set Item 0 to `PressStart2P-Regular.ttf`.
7. Plug in your iPhone, pick it at the top of Xcode (scheme **App**), and press ▶ Run. The first time, your iPhone may ask you to trust the developer in Settings › General › VPN & Device Management.
8. Open Tanklet once and play for a moment, then long-press your Home Screen, tap **+** or **Edit**, search **Tanklet**, and add a widget.

If Xcode shows a red error, copy its text and send it to Claude.

## Android

1. Install **Android Studio** from developer.android.com.
2. In Android Studio, **Open** the folder `Tanklet/app/android` and wait for it to finish syncing (bottom bar).
3. On your Android phone, turn on Developer options and **USB debugging**, plug it in, pick it at the top, and press ▶ Run.
4. Open Tanklet once, then long-press your Home Screen › **Widgets** › **Tanklet**, and drag in a small, medium or large one.

## After changing anything in this folder

Run `npx cap sync` in `Tanklet/app` before building again. Game changes don't need this: they go live at tanklet.app.
