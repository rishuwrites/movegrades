# MoveGrades — Architecture & Licensing Decisions Pending Approval

This document records open decisions that require the repository owner's choice before shipping a new public release or changing `package.json` / `LICENSE`.

---

## Decision 1: Project Licence & Stockfish 19 (GPL-3.0) Compliance

**Current state:**
- `package.json:16` still declares `"license": "ISC"`.
- No root `LICENSE` file exists yet. (Not modified pending your choice.)
- `stockfish@19.0.2` (**GPL-3.0**) is bundled directly in `public/stockfish/stockfish-19-lite-single.{js,wasm}` and inside the Android APK (`assets/public/stockfish/`).

### Option A — Whole Project Licensed Under GPL-3.0
- **How it works:** Re-license MoveGrades source code under **GPL-3.0-or-later** (update `package.json`, add root `LICENSE` with full GPL-3.0 text).
- **Source-offer obligation (GPL-3.0 §6):**
  - Every distributed build (website bundle and Android APK) must be accompanied by the **complete corresponding source code** (or a written offer valid for at least 3 years), including build scripts, app source, and the exact `stockfish-19-lite-single` source/version used.
  - Hosting the full source publicly on GitHub at the exact release tag (`v1.0.1`, etc.) plus linking it from the site/APK credits satisfies this for network/release distribution, provided no proprietary modifications are withheld.
- **AdMob proprietary-SDK conflict (CRITICAL):**
  - Google Mobile Ads SDK (pulled in by `@capacitor-community/admob` in Android builds) is **proprietary, closed-source software** with terms incompatible with GPL-3.0.
  - Under strict GPL-3.0 interpretation, **you cannot legally combine GPL-3.0 code and a proprietary ad SDK into a single distributed Android APK** unless:
    1. You remove proprietary AdMob from the GPL-3.0 APK build (e.g., ship an ad-free FOSS APK, and keep web ads separate as a server-served script not linked into the binary), **OR**
    2. All copyright holders of the non-Stockfish code grant a GPL-3.0 **Additional Permission (§7)** linking exception for Google Mobile Ads — **note:** this exception **cannot** override the licence of Stockfish itself unless Stockfish is isolated as a separate program communicating at arm's length.
- **Pros:** Simplest compliance for an open-source ad-free app; welcomes contributors; eligible for F-Droid if proprietary SDKs (Firebase/AdMob) are removed.
- **Cons:** Makes the entire app open-source; **conflicts with closed-source AdMob** in the same Android APK if not separated.

### Option B — Own-Licence App + Stockfish as a Separately Licensed Component
- **How it works:** Keep MoveGrades' own code under your chosen licence (e.g., proprietary/source-available or MIT/Apache-2.0) while treating **Stockfish 19** (`stockfish-19-lite-single.{js,wasm}`) as a separate GPL-3.0 program communicating only over the standard **UCI text protocol** via an isolated Web Worker boundary.
- **Why this may or may not hold up legally:**
  - The FSF generally considers communication over standard text pipes/protocols (like UCI over `postMessage` to an independent engine binary/worker) to be "aggregate" / "mere aggregation" rather than a single derivative program — **however**, bundling Stockfish *inside the same APK / distribution archive* makes the separation argument weaker than having the user download the engine separately or running it as an external process.
  - It is a well-known grey area in GPL-3.0 enforcement (notably debated around Stockfish apps on Google Play / App Store).
- **Source-offer obligation (GPL-3.0 §6):**
  - You **still** must provide the complete corresponding source code (and build instructions / licence text) for **Stockfish 19** and the `stockfish.js` wrapper you distribute — NOT your proprietary UI code if they are genuinely separate works.
  - If you modify any file in Stockfish or `stockfish.js`, those modifications **must** remain GPL-3.0 and be published.
- **AdMob proprietary-SDK conflict:**
  - Under Option B, **MoveGrades' own UI/wrapper** (not Stockfish) integrates with AdMob/Firebase. If your legal review accepts UCI-over-Worker as mere aggregation, AdMob does not taint Stockfish.
  - If someone challenges whether bundling `stockfish-19-lite-single.wasm` inside the same APK creates a combined work, the conservative fallback is either **removing AdMob** or **downloading Stockfish separately** on first launch from an official GPL-3.0 release rather than embedding it inside the APK.
- **Pros:** Lets you keep proprietary monetization (AdMob / AdSense) and your own app licence while staying transparent about Stockfish.
- **Cons:** Higher legal nuance; **does NOT eliminate** the GPL-3.0 source-offer requirement for Stockfish; verify before commercial Play Store launch (this document is engineering analysis, not formal legal advice).

### Recommended Next Step
1. Choose **Option A** (full GPL-3.0, drop proprietary AdMob from Android APK) **or** **Option B** (separate-component UCI boundary, explicit Stockfish source offer + `THIRD_PARTY_NOTICES.md`, optional future review of downloading WASM on first run if using AdMob).
2. Until you choose, `package.json` `"license"` remains unchanged (`ISC`) and no root `LICENSE` file has been added.

---

## Decision 2: Board Theme Stored ID (`chesscom-green`)

- **Current change (Step 1):** Visible display name in `src/config/themes.ts` changed from `'Chess.com Green/Cream'` → **`'Classic Green'`**.
- **Stored ID unchanged:** `'chesscom-green'` is intentionally kept in `src/config/themes.ts`, `src/types/chess.ts`, and `firestore.rules` so existing users' saved `localStorage` preferences (`mg_preferences_v1`) and Firestore documents continue validating without breaking.
- **Future migration option (if you want the ID renamed later):**
  1. Add `'classic-green'` to `BoardThemeId`, `BOARD_THEMES`, and `firestore.rules` allow-list alongside `'chesscom-green'` (dual-accept period).
  2. In `storageService.getPreferences()`, silently migrate `'chesscom-green'` → `'classic-green'` on load and persist.
  3. After a release cycle or two, drop `'chesscom-green'` from `firestore.rules` and UI types.

---

## Decision 3: Canonical Android Signing Keystore

Two different signing certificates exist between GitHub Release `v1.0.0` (`9618cc53...`) and the local build (`f15086b0...`). See `RELEASE.md` for full details and local `keytool` verification commands. No release APK will be built until you confirm which keystore is canonical and whether to add JSON **Import / Restore** to `SettingsView.tsx` before any key switch.

---

## Decision 4: Hosting Comparison — Cloudflare Pages vs GitHub Pages (To Be Completed in Step 3)

In **Step 3 (Performance)**, we will benchmark compressed (gzip/brotli) deployments and compare:
- **GitHub Pages:** Zero-cost static hosting, no custom HTTP headers (`_headers`), so Stockfish stays `lite-single` (single-threaded, no COOP/COEP).
- **Cloudflare Pages:** Zero-cost static hosting, supports `_headers` (`Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp`), enabling optional multi-threaded Stockfish WASM while keeping `lite-single` as fallback. Note: COOP/COEP requires auditing compatibility with AdSense and Firebase Auth popups.
