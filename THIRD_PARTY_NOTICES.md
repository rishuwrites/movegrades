# Third-Party Notices

MoveGrades bundles or depends on the following open-source and third-party software packages. All copyrights remain with their respective owners.

> **Licence:** MoveGrades is licensed under **GNU GPL-3.0-or-later** (see root `LICENSE`). Production proprietary AdMob ads remain disabled (`useTestAds: true`). Full source code is available at https://github.com/rishuwrites/movegrades.

## Bundled Chess Engine (Copyleft — GPL-3.0)

### Stockfish 19 (`stockfish@19.0.2` via `nmrugg/stockfish.js`)
- **Files bundled:** `public/stockfish/stockfish-19-lite-single.js`, `public/stockfish/stockfish-19-lite-single.wasm` (also copied into the Android APK under `assets/public/stockfish/`).
- **Licence:** GNU General Public License v3.0 (GPL-3.0)
- **Upstream Source:**
  - Stockfish: https://github.com/official-stockfish/Stockfish
  - stockfish.js WASM wrapper: https://github.com/nmrugg/stockfish.js
- **Notice:** Stockfish runs locally inside a dedicated Web Worker / WASM sandbox. Corresponding source code and licence terms are available from the upstream repositories listed above and (once a release licence option is chosen in `DECISIONS.md`) via MoveGrades' source-offer mechanism.

## Runtime Dependencies

| Package | Purpose | Declared Licence |
| --- | --- | --- |
| `react` / `react-dom` | UI framework | MIT |
| `react-router-dom` | Client-side routing | MIT |
| `chess.js` | Chess rules, FEN & PGN parsing | BSD-2-Clause |
| `lucide-react` | UI icons | ISC |
| `@capacitor/core`, `@capacitor/android`, `@capacitor/haptics`, `@capacitor/splash-screen`, `@capacitor/status-bar` | Android WebView bridge & native plugins | MIT |
| `@capacitor-community/admob` | Google Mobile Ads Capacitor bridge (test mode only currently) | MIT |
| `firebase` | Optional Auth & Cloud Firestore SDK | Apache-2.0 |
| `@fontsource/plus-jakarta-sans` | Self-hosted Plus Jakarta Sans font | SIL OFL-1.1 |
| `@fontsource/jetbrains-mono` | Self-hosted JetBrains Mono font | SIL OFL-1.1 |

## Proprietary / Optional SDKs (Not Active in Pre-Launch)

- **Google Mobile Ads SDK (Android AdMob):** Proprietary terms by Google LLC. Currently configured with Google **test IDs only** (`useTestAds: true`). See `DECISIONS.md` for GPL-3.0 interaction analysis before enabling production ads.
- **Google AdSense (Web):** Optional external script loaded only when `VITE_ADSENSE_CLIENT` is configured and user consent permits.

## Chess Piece Graphics

- `src/assets/pieces/staunton.ts`: Inline Staunton-style SVG piece vectors rendered locally without external image requests. Verify provenance and document exact attribution if derived from an existing open-source set before public release.

## Public APIs (Called Only on User Action)

- **Chess.com Public API** (`api.chess.com/pub/...`) — optional user-initiated profile/game import. MoveGrades is not affiliated with or endorsed by Chess.com.
- **Lichess Public API** (`lichess.org/api/...`) — optional user-initiated profile/game import. MoveGrades is not affiliated with or endorsed by Lichess.
