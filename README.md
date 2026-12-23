# Gang Fight

A one-on-one arcade fighting game with six cartoon fighters, combos and big special moves.

![Gang Fight](docs/screenshot.jpg)

## Play on Android

1. On your phone, download **[GangFight.apk](../../releases/latest/download/GangFight.apk)**
2. Open the file and allow installs from your browser if Android asks
3. Tap Install, then turn your phone sideways

It works offline, asks for no permissions and has no ads. It needs Android 8 or newer.

## Play on a computer

Download this repository and open `app/src/main/assets/index.html` in a browser.

| Action | Phone | Keyboard |
|---|---|---|
| Move, crouch | Stick | A, D, S |
| Jump | Jump | W |
| Dash | Flick the stick twice | Tap A or D twice |
| Punch, kick | Punch, Kick | J, K |
| Block | Hold Block | Hold L |
| Special, when the energy bar is full | Special | I |

## Fighters

| Fighter | Special move |
|---|---|
| Volt | Gigawatt Beam |
| Duke | Golden Quake |
| Titan | Meteor Rush |
| Storm | Violet Cyclone |
| Blaze | Solar Barrage |
| Bloom | Petal Nova |

You can rename them from the Names screen. Names are kept on your device only.

## How it is made

Plain JavaScript and Canvas, with no libraries. All sound is generated in code. The Android app is a small WebView shell, and GitHub Actions builds the APK on every push. Fonts are Bangers and Chakra Petch, under the SIL Open Font License.
