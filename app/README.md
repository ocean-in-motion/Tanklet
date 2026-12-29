# Tanklet app (iPhone and Android)

This folder is the App Store and Google Play version of Tanklet, with the Home Screen widgets.

- The app opens the live game at https://tanklet.app, so every game update you release reaches the app without a new app version.
- App ID (bundle ID): `app.tanklet`. Change it in `capacitor.config.json` before your first upload if you want a different one: it can't change after the app is in the stores.
- The game sends the widget the player's name, skin color, Gas, Rest, Condition and pixel art of their tank, floor and wall. The widgets redraw on their own every 20 to 30 minutes: the tank moves to a new spot and Gas and Rest drain on the game's own clock.

## Building without a Mac (how it's done now)

Both apps build on GitHub's machines. On github.com/ocean-in-motion/Tanklet open **Actions**:
- **iPhone app to TestFlight** › Run workflow: builds, signs with a temporary App Store certificate (revoked when it's done) and uploads. The build shows up in the TestFlight app a few minutes later.
- **Android app (test APK)** › Run workflow: download "Tanklet-android" from the finished run and install the .apk on an Android phone.

The iPhone build uses the repo secrets APPLE_TEAM_ID, ASC_KEY_ID, ASC_ISSUER_ID and ASC_KEY_P8 (an Admin App Store Connect API key).

## First time on your MacBook

1. Install **Xcode** from the Mac App Store.
2. Get the project onto your Mac with its packages (Claude can do this for you): the Tanklet repo with `npm install` run in `Tanklet/app`.

## iPhone

The widget is already set up in the Xcode project: the **TankletWidget** target (iOS 17+), its font, and the App Group `group.app.tanklet` for both the app and the widget. You only pick your team and run.

1. In Finder, open `Tanklet/app/ios/App/App.xcodeproj` (Xcode opens). Wait for "Resolving packages" at the top to finish.
2. Click **App** at the top of the left list. Under **Targets** click **App**, then **Signing & Capabilities**, and set Team to **OIM COLLECTIVE LLC**.
3. Under **Targets** click **TankletWidget**, **Signing & Capabilities**, and set Team to **OIM COLLECTIVE LLC** too.
4. Plug in your iPhone, pick it at the top of Xcode (scheme **App**), and press ▶ Run. The first time, your iPhone may ask you to trust the developer in Settings › General › VPN & Device Management, and to turn on Developer Mode.
5. Open Tanklet once and play for a moment, then long-press your Home Screen, tap **+** or **Edit**, search **Tanklet**, and add a widget.

If Xcode shows a red error, copy its text and send it to Claude.

## Android

1. Install **Android Studio** from developer.android.com.
2. In Android Studio, **Open** the folder `Tanklet/app/android` and wait for it to finish syncing (bottom bar).
3. On your Android phone, turn on Developer options and **USB debugging**, plug it in, pick it at the top, and press ▶ Run.
4. Open Tanklet once, then long-press your Home Screen › **Widgets** › **Tanklet**, and drag in a small, medium or large one.

## After changing anything in this folder

Run `npx cap sync` in `Tanklet/app` before building again (it also points the iPhone project back at its `symlinks` folder, which is fine). Game changes don't need this: they go live at tanklet.app.
