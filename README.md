# Tanklet

A top-down toy tank battle game for phones, built as a single `index.html` file.

- Drive with the thumbstick, tap the arena to aim and fire, and tap Bomb to plant a mine.
- 100 missions with 9 enemy tank types, an extra life every 5 missions, and missions 21–100 unlocked after clearing mission 20.
- Skippable tutorial on mission 1.
- Online co-op on two phones: one player hosts, the other joins with a 4-digit code (uses Supabase Realtime; works from the GitHub Pages link).
- Secret skins unlocked with one-use codes (Pause > Skins). The owner makes codes on a private code maker page.
- Power-ups unlock after clearing every 10th mission: Armor plate, Shield, Triple shot, Missile, Smoke screen, Radar, Freeze blast, Decoy and Rapid fire.

Open `index.html` in a browser, or turn on GitHub Pages for this repo to play it from a link.

Built by O.I.M.

## Skins
- **Color Wheel** is free for everyone: pick any colour and brightness in Pause > Skins.
- Code-unlock skins: Galaxy, Camo, Gold, Silver, Copper, Peppermint, Midnight, Ocean, Hot Rod, Bubblegum, Robot, Military, Roscoe, Rubber Ducky. Paid skins have no bow; only Tanklet and Color Wheel wear it.

## Bullets
Looks only (same size, speed and bounces). Laser, Dagger, Apple, Fireball, Bubble and Energy Can unlock with codes. Mini Duckies come in the Rubber Ducky package (skin + bullets, one code).

## Endless mode
After clearing mission 100 you can keep going: every mission from 101 on gets a freshly generated map and 8 to 10 random enemies, with a new set each time you start endless.

## Keyboard
Arrows/WASD drive, Enter fires, Space drops a bomb, Esc pauses, and number keys 1 to 8 fire each power-up in the order you earned it.

## Accounts
Pause > Sign in to save. Email + password via Supabase Auth (email confirmation off). Each player's save lives in the `player_saves` table (row-level security: players can only read and write their own row). Signing in merges the save on the phone with the account: the further-along save wins, and unlocked skins, bullets and medals are never lost.

## The enemy crew
Pebble (mission 1), Scout (2), Zipper (4), Digger (7), Splitter (9: shells split in two on their first bounce), Blaster (11), Sprayer (13: fires a fan of three), Sniper (14), Viper (16), Blinker (18: teleports around the arena), Bolt (50) and Ghost (90: invisible). Missions 1 to 20 each have their own hand-built map.

## Home, map and settings
The game opens on a home screen (Play, Skins, Co-op, Settings, Account). Play opens a mission map: 100 stops across 10 zones (Toy Room, Sandbox, Backyard, Puddle Park, Pillow Fort, Candy Shop, Frozen Pond, Garage, Rooftop, Starlight) with power-up gates between them, then Endless at the top. After each win your tank moves to the next stop. Settings: sound and music volume, vibration, left-handed controls, tutorial, account (including Delete my account, required by Apple).

## Loadouts
Each of the 11 launch loadouts is a tank skin + a matching bullet + a shot sound; one code unlocks all three and players mix and match. Rubber Ducky, Roscoe, Bubblegum, Peppermint, Gold, Galaxy, Robot, Knight, Dragon, Bush, Bubble Bath. Single skins (code unlock): Camo, Silver, Copper, Midnight, Ocean, Hot Rod, Military. Free: Tanklet (with its own bullet and sound) and Color Wheel.

## Credits

Pixel font: Silkscreen by the Silkscreen Project Authors, SIL Open Font License 1.1.

## Friends, Weekly Challenge, Shop (Dec 2026)

- **Friends:** signed-in players get a display name, a friend code (TNK-XXXX) and a custom icon (tank, colour, badge). Add friends by code, see what mission they're on and their challenge time, and send each friend one free gift a day (a supply crate: armour for the next mission plus a Pass point).
- **Weekly Challenge:** one seeded map for everyone each week (new every Monday, UTC). One life, fastest clear wins. Friends and Everyone leaderboards. The top 10 each week earn the Champion trail.
- **Shop (test mode):** Starter Pack, Tanklet Pass (Frost Season), No-ads rewards, every-loadout deal, trails and explosions, tip jar, gifting (coming with the app). Real payments arrive with the app version. On the website, buying only works on the private test link `?shoptest=1` (turn it off with `?shoptest=0`).
- **Rewarded ads (test mode):** extra life on Game over (keeps your medal run), a daily supply drop, and a 3-mission loadout test drive. Opt-in only, 5 a day, skipped instantly with No-ads rewards.
- **Cosmetics:** tread trails and explosion styles, picked in Loadouts.

## Bosses, stars, trophies and the Garage (Dec 2026)
- Every 10th mission ends its zone with a boss: 10 bosses, each with its own trick, a health bar, and backup at half health.
- Every mission has 3 stars: clear it, clear it without getting hit, and beat the target time.
- Stars buy Garage upgrades (treads, shells, magazine, rubber rounds, boss plating). Upgrades are never sold and switch off in the Weekly Challenge.
- 14 trophies unlock free rewards: trails, explosions, badges and Garage decor. Extra decor is in the Shop.
- Juice: hit freeze, bounce sparks, Double/Triple/Bank shot text. Screen shake can be turned off in Settings.
- Lives are capped at 5. Weekly Challenge and Lucky Spin live under Mini Games.

## The Garage (Dec 2026)
- A top-down room for your tank: walls, floors, rugs and furniture you can drag, rotate and put away (Edit room).
- Drive with the joystick or tap the floor. Tap furniture to use it, and tap your tank to check its needs.
- Needs: Gas (gas pump mini-game, 1 T Buck), Rest (sleep on the bed, keeps going while the app is closed) and Condition (workbench repair puzzle: wires, then gears, random every time).
- Needs never hurt you in battle. A happy tank (all needs over 60%) earns 3 T Bucks a day.
- Shop: furniture, furniture skins, floors and walls. All Garage decor and Lucky Spin sets work as furniture.

## Map Maker (Dec 2026)
- Mini Games › Map Maker: paint walls, crates and holes, place your start and up to 10 enemies (bosses you've beaten too).
- Beat your own map once to unlock sharing. Send it to a friend (shows in their 🔔 inbox and "From friends"), or share a link.
- Custom maps are one-life runs and don't give stars or pass points. Upgrades now live on the mission map (cyan star button).

## Chat, shop and repairs (Dec 2026)
- **Friend chat:** Friends → Messages, or 💬 next to a friend. Typed messages, quick messages, and share cards (play my map, weekly challenge time, "I did this today"). Nothing is sent by itself. Links, emails and phone numbers are masked. Server: `tk_chat` table plus `tk_chat_send`, `tk_chat_with`, `tk_chat_threads` and `tk_set_chat_off`.
- **Parental control:** Settings → Free chat. With it off, only quick messages and cards work. An optional 4-number parent PIN is needed to turn it back on.
- **Buy in place:** the Shop sells T Bucks, the Tanklet Pass, the Starter Pack, No-ads, coffee and gifts. Skins sells loadouts, trails and explosions. The Garage sells furniture, floors, walls and decor. Running short on T Bucks offers a trip to the Shop.
- **Repair gearbox:** drag small, medium and large gears and belts of length 2 and 3 onto pegs. Each puzzle is random and always solvable, with decoy parts in the tray.
- **Gas pump:** snap the nozzle in, tap Pay 1 T Buck, swipe the card, then pump for as long as the ad runs (a real rewarded ad in the app).

## Ocean chat, votes and Admin (Dec 2026)
- **Ocean chat:** pinned at the top of everyone's Messages. Player messages are emailed to oceaninmotionco@gmail.com with the subject "NEW TANKLET MESSAGE". Supabase: `tk_ocean_msgs`, `tk_ocean_inbox`, `tk_ocean_feed`, `tk_ocean_send`.
- **Admin page** (`admin/`, old `admin.html` redirects; `maker.html` redirects there): Codes, Ideas, Messages (send to everyone, reply to one player) and Votes.
- **Loadout of the Month vote:** pick 3 ideas in Admin → Votes. A vote card goes to everyone's Ocean chat. Each player gets 1 free vote, plus up to 5 extra votes at 10 T Bucks each. Reveal shows the podium pop-up with the top 3 and the Loadout of the Month.
- **Invites:** 3 friends who make an account from your link and clear their first mission = 500 T Bucks, up to 2 times.
- **Map Maker weapon:** pick which special weapon players get on your map (or none, or their own). It's stored in the share link.

## Admin (admin/)
- **Home:** today's to-dos (new reports, messages, ideas, votes to start or reveal), player numbers, sign-ups for the last 14 days, quick links.
- **Messages:** message everyone, player messages with Reply / Replied marks, and a separate list of player reports with a "Look up" button.
- **Players:** search by friend code or name to see mission, friends, join date, last played, and reports. Message them or make them a code.
- **Codes, Ideas, Votes:** as before.
- Needs `admin.sql` (tk_admin_stats, tk_admin_player) run once in Supabase.

## Sounds
Admin > Sounds lists every sound from `sfx/sounds.json`. When a new sound is added to the game, add it to that file too (key, kind, name, where).
Sounds Ocean replaces in Admin are stored in the Supabase `sounds` bucket and the `tk_sounds` table; the game loads them at start.
"Save as originals" in Admin > Sounds runs the GitHub workflow `.github/workflows/save-sounds.yml`, which copies the changed sounds into `sfx/` (volume built in) and lists built-in replacements in `sfx/baked.json`. Admin then clears the saved changes the next time the Sounds tab opens.
