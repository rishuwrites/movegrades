# MoveGrades — Step 0 Read-Only Audit (`website-v2`)

- **Repository:** `github.com/rishuwrites/movegrades` (local path: `c:\chess\movegrades-final`)
- **Branch:** `website-v2` (branched from `main` at `633b6c4`; no application source files modified)
- **Audit Scope:** Read-only baseline audit of site routes, bundle sizes, mobile Lighthouse scores, accessibility, SEO, links, network requests, and **Known Facts 1–7**.
- **Generated:** 2026-12-22

---

## 1. Routes (`src/App.tsx`)

All 15 routes are registered under `<BrowserRouter basename={import.meta.env.BASE_URL}>` and **eagerly imported** (no `React.lazy` / route code-splitting):

| Route | Component | In `public/sitemap.xml`? | Notes |
| --- | --- | --- | --- |
| `/` | `HomeView` | Yes | Landing & dashboard |
| `/import` | `ImportView` | Yes | Chess.com / Lichess / PGN / Demos |
| `/analyze` | `AnalyzeView` | Yes | Full game review |
| `/mistakes` | `MistakesView` | Yes | Blunder Bank (SM-2) |
| `/brilliants` | `BrilliantsView` | Yes | Brilliant Bank |
| `/benchmark` | `BenchmarkView` | Yes | Currently labelled `CAPS2 Benchmark` |
| `/openings` | `OpeningsView` | Yes | Local ECO openings & stats |
| `/play` | `PlayView` | Yes | Play vs Stockfish |
| `/editor` | `EditorView` | **No** | Board Editor |
| `/domination` | `DominationView` | Yes | Domination Arcade |
| `/settings` | `SettingsView` | **No** | Settings, engine check, legal/data controls |
| `/download` | `DownloadView` | Yes | Android APK download page |
| `/privacy` | `PrivacyView` | Yes | Privacy Policy |
| `/terms` | `TermsView` | Yes | Terms of Service |
| `*` | `NotFoundView` | N/A | SPA 404 fallback |

---

## 2. Production Bundle Sizes (`dist/`)

**Total `dist/` size:** `4,319,873` bytes (`4.12 MB`)

| Asset | Size (KB) | Bytes | Notes |
| --- | ---: | ---: | --- |
| `dist/stockfish/stockfish-19-lite-single.wasm` | 1,802.7 | 1,845,971 | Offline Stockfish 19 WASM (deferred; not fetched on initial page load) |
| `dist/assets/index-BMPIOS-o.js` | 1,258.3 | 1,288,499 | Single un-split app bundle (all 14 routes + Firebase SDK + opening data) |
| `dist/icons/og-image.png` | 187.5 | 191,970 | 1200×630 Open Graph image |
| `dist/icons/icon-512.png` | 98.5 | 100,821 | PWA icon |
| `dist/assets/index-DfXTfBXq.css` | 85.6 | 87,659 | Single render-blocking stylesheet |
| `dist/assets/vendor-DAwM_MI_.js` | 50.0 | 51,161 | `react`, `react-dom`, `react-router-dom` |
| `dist/assets/chess-4YJtV_R7.js` | 36.8 | 37,714 | `chess.js` |
| `dist/stockfish/stockfish-19-lite-single.js` | 27.7 | 28,371 | Stockfish 19 worker loader |
| `dist/icons/icon-192.png` | 23.6 | 24,120 | PWA icon |
| `dist/icons/apple-touch-icon.png` | 22.2 | 22,700 | Apple touch icon |
| `dist/assets/icons-Dq1uGUJ_.js` | 19.7 | 20,187 | `lucide-react` |
| `dist/assets/web-*.js` (2 files) | 2.6 | 2,667 | Capacitor web shims |
| Bundled fonts (`@fontsource/*`, `.woff`/`.woff2`) | — | — | Both `latin`, `latin-ext`, `cyrillic`, `greek`, `vietnamese` + legacy `.woff` bundled |
| `dist/index.html`, SVGs, `manifest.json`, `sitemap.xml`, `version.json`, `ads.txt`, `app-ads.txt`, `robots.txt`, `_redirects` | < 3 each | — | Static metadata & assets |

`vite.config.ts` sets `sourcemap: false` and only splits `vendor`, `chess`, and `icons` into `manualChunks`. No route-level lazy loading or Firebase manual chunking is configured.

---

## 3. Mobile Lighthouse 13.9.1 Scores

Measured via `npx lighthouse` against local `vite preview` (`http://localhost:4178`) with mobile throttling. Saved JSON reports are in scratch storage (`scratch/audit/lh/{home,download,import,analyze}.json`).

| Route | Perf | A11y | BP | SEO | FCP | LCP | TBT | CLS | Speed Index |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `/` | **57** | 100 | 100 | **92** | 8.8 s | 8.8 s | 0 ms | 0.003 | 8.6 s |
| `/download` | **58** | 100 | 100 | **92** | 7.7 s | 7.7 s | 30 ms | 0.052 | 7.6 s |
| `/import` | **59** | **86** | 100 | **92** | 7.5 s | 7.5 s | 0 ms | 0.025 | 7.0 s |
| `/analyze` | **62** | 100 | 100 | **92** | 6.9 s | 6.9 s | 0 ms | 0.003 | 5.4 s |

### Exact Failing Audits (`score < 0.9`)

- **Performance (all 4 routes, 11 audits):**
  - `first-contentful-paint` (score `0`–`0.01`, 6.9–8.8 s)
  - `largest-contentful-paint` (score `0.01`–`0.06`, 6.9–8.8 s)
  - `speed-index` (score `0.17`–`0.56`, 5.4–8.6 s)
  - `interactive` (score `0.35`–`0.54`, 6.9–8.8 s)
  - `render-blocking-insight` (score `0`, est. savings `870–880 ms` — `assets/index-DfXTfBXq.css`, `38,145` transfer bytes, `884 ms` wasted on `/`)
  - `network-dependency-tree-insight` (score `0`)
  - `lcp-breakdown-insight` (score `0`)
  - `unminified-javascript` (score `0.5`, est. savings `39 KiB`)
  - `unused-css-rules` (score `0`, est. savings `33–34 KiB`)
  - `unused-javascript` (score `0.5`, est. savings `201–205 KiB`)
  - `mainthread-work-breakdown` (score `0`–`0.5`, `3.0–3.7 s`)
- **Accessibility (`/import` only, score `86`):**
  - `heading-order` (`score=0`): `<h3 class="text-sm font-bold text-slate-100">` skips heading level.
  - `label` (`score=0`): Year `<input type="number">` has a visual `<label>` with no `htmlFor`/`id` association (`src/pages/ImportView.tsx:328-334`).
  - `select-name` (`score=0`): Month and Time Control `<select>` elements have visual `<label>` elements with no `htmlFor`/`id` association (`src/pages/ImportView.tsx:337-364`).
  - *(Note: Username `<input>` at `src/pages/ImportView.tsx:317-325` also lacks `htmlFor`/`id`.)*
- **Best Practices (all 4 routes, score `100`):**
  - `valid-source-maps` (`score=0`, informational penalty only — `sourcemap: false` in `vite.config.ts`).
- **SEO (all 4 routes, score `92`):**
  - `link-text` (`score=0`): 1 link without descriptive text — `<NavLink to="/settings">More</NavLink>` in the mobile bottom tab bar (`src/components/Layout.tsx:44,297-309`).

---

## 4. Additional Accessibility, SEO & PWA Gaps

- **Duplicate metadata across all routes:** Because there is no per-route head management or prerendering, `/`, `/download`, `/import`, and `/analyze` all serve the exact same `<title>`, meta description, and `<link rel="canonical" href="https://movegrades.com/" />` from `index.html`.
- **Missing structured data & i18n SEO:** No JSON-LD (`SoftwareApplication`, `FAQPage`), no `hreflang` (`en`/`hi`), no Hindi pages.
- **PWA service worker:** No service worker is registered; `public/manifest.json` exists with `"id": "https://movegrades.com/"` and relative `start_url`/`scope: "./"`.
- **Mobile layout check (Playwright `390×844`):** `0` broken images, `0` images missing `alt`, `0` buttons without accessible name, `0` horizontal overflow at `390 px`.

---

## 5. Premature / Broken / Placeholder Links

- **Unowned domain `https://movegrades.com`:** Referenced in the desktop footer (`src/components/Layout.tsx:277`), canonical/OG/Twitter meta tags (`index.html`), `public/sitemap.xml` (12 URLs), `public/robots.txt`, `public/manifest.json`, `src/pages/PrivacyView.tsx`, `src/pages/TermsView.tsx`, `src/pages/DownloadView.tsx`, and exported PGN/Markdown/PNG share cards (`src/services/exportService.ts`). Because the domain is not owned yet, visitors and crawlers hit a dead/unowned domain.
- **Not yet verified via live HTTP crawler:** External URLs (`github.com/...`, `api.chess.com`, `lichess.org`) were **not** crawled with an automated link checker during Step 0.

---

## 6. Complete Network Request Inventory

### Initial Page Load (Playwright check on `/`, `/download`, `/import`, `/analyze`)
- **External requests:** `0` (`extReqs: []`)
- **WASM loaded on initial load:** `false` (Stockfish 19 WASM is deferred until analysis / play / engine check)
- **Console errors:** `0`
- **Local requests:** 11–14 requests per route (HTML, JS chunks, CSS, bundled `@fontsource` fonts, SVGs/icons, `version.json` on `/download`).

### Conditional / On-Action Network Requests in `src/`
| Location | URL / Destination | Trigger |
| --- | --- | --- |
| `src/components/Layout.tsx:68` | `https://movegrades.com/version.json` (`cache: 'no-store'`) | Android native app launch only |
| `src/pages/DownloadView.tsx:38` | `${import.meta.env.BASE_URL}version.json` | Opening `/download` |
| `src/components/AdBanner.tsx:27` | `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=...` | Only when `VITE_ADSENSE_CLIENT` is configured and ads enabled |
| `src/services/importService.ts:86-87` | `https://api.chess.com/pub/player/{user}` & `/stats` | User clicks verify/load profile |
| `src/services/importService.ts:136,203-204,242` | `https://api.chess.com/pub/player/{user}/games/...` & `/pub/{daily,live}/game/{id}` | User imports Chess.com games / URL / benchmark |
| `src/services/importService.ts:111,312,378` | `https://lichess.org/api/user/{user}`, `/api/games/user/{user}`, `/game/export/{id}` | User verifies or imports Lichess games |
| `src/config/firebase.ts` + `src/services/authService.ts` | Firebase Auth / Cloud Firestore endpoints | Only when `VITE_FIREBASE_*` env vars are configured and user signs in / syncs |
| `@capacitor-community/admob` | Google Mobile Ads SDK (test app ID currently in `AndroidManifest.xml:14`) | Android native app only, subject to consent/ad-free state |

---

## 7. Verification of Known Facts 1–7 (+ Branding & Naming Check)

### Fact 1 — Hard-coded `https://movegrades.com` (**CONFIRMED**)
Found across the following repo files (excluding `node_modules`, `dist`, `android/app/src/main/assets`):
- `index.html`: lines `16` (canonical), `30` (`og:url`), `31` (`og:image`), `37` (`twitter:url`), `43` (`twitter:image`)
- `public/ads.txt:1` & `public/app-ads.txt:1` (comments)
- `public/manifest.json:4` (`"id"`)
- `public/robots.txt:4` (`Sitemap:`)
- `public/sitemap.xml`: 12 `<loc>` entries (lines `4, 9, 14, 19, 24, 29, 34, 39, 44, 49, 54, 59`)
- `src/components/Layout.tsx`: lines `68` (update check fetch), `277–278` (footer link)
- `src/pages/DownloadView.tsx:136` (copy text)
- `src/pages/PrivacyView.tsx:7` (header label)
- `src/pages/TermsView.tsx:6,15` (header label + Terms text)
- `src/services/exportService.ts`: lines `19` (`[Site ...]`), `78` (Markdown footer), `118` (comment), `329` (PNG watermark)
- `BRANDING.md:5`, `DEPLOY_AND_ADS.md:3,13,43,63,73`

No `VITE_SITE_URL` config module or build-time generator currently exists.

### Fact 2 — Android Update Check Security (**CONFIRMED**)
In `src/components/Layout.tsx:54,68-74`:
- Hard-codes `fetch('https://movegrades.com/version.json', { cache: 'no-store' })`.
- Checks only `data && data.versionCode > CURRENT_ANDROID_VERSION_CODE && data.apkUrl` (`CURRENT_ANDROID_VERSION_CODE = 1`).
- **Missing:** configurable update URL (defaulting to raw GitHub `public/version.json`), `https:` scheme enforcement, host allow-list (`github.com`, `objects.githubusercontent.com`, own domain when configured), SHA-256 display in banner, and unit tests.

### Fact 3 — GitHub Pages Workflow Base Path & `CNAME` (**CONFIRMED**)
In `.github/workflows/deploy-pages.yml:38-39`:
- Hard-codes `npx vite build --base=/movegrades/` (not parameterized by an env var).
- Runs `cp dist/index.html dist/404.html` (good SPA fallback).
- No conditional `CNAME` creation when `VITE_CUSTOM_DOMAIN` is set.

### Fact 4 — Stale `public/version.json` & `versionCode` (**CONFIRMED**)
- `public/version.json` currently lists:
  - `version`: `"1.0.0"`, `versionCode`: `1`
  - `apkUrl`: `"https://github.com/rishuwrites/movegrades/releases/latest/download/movegrades-v1.0.0.apk"`
  - `apkSize`: `"9.69 MB (10,164,815 bytes)"` (matches the **GitHub Release** APK, not the local build)
  - `sha256`: `"b6347e2a1b2f409cc8bcc1095e49922ccd9ad659f55548057e8c7f5cdd1640ea"` (matches **GitHub Release** APK; **does not match** local `movegrades-v1.0.0.apk` SHA-256 `ed5bfd87...`)
  - `notes`: UTF-8 em-dash (`—`) renders cleanly when read as UTF-8.
- `android/app/build.gradle:16-17` has `versionCode 1`, `versionName "1.0.0"`.
- `android/variables.gradle:2-4` has `minSdkVersion = 23`, `compileSdkVersion = 35`, `targetSdkVersion = 35`.
- `scripts/make-version-json.mjs` and `RELEASE.md` do **not** exist yet.

### Fact 5 — APK Signing Certificate Comparison (**CRITICAL MISMATCH CONFIRMED**)
Checked strictly using `apksigner.bat verify --print-certs` and `Get-FileHash` on the two APK files (Android build-tools `36.1.0`). No `.jks` or `keystore.properties` files were read, printed, or moved.

| Artifact | Size (bytes) | File SHA-256 | Signer DN | Cert SHA-256 | Cert SHA-1 |
| --- | ---: | --- | --- | --- | --- |
| GitHub Release `v1.0.0` (`gh_release_v1.0.0.apk`) | 10,164,815 | `b6347e2a1b2f409cc8bcc1095e49922ccd9ad659f55548057e8c7f5cdd1640ea` | `CN=MoveGrades, OU=Mobile, O=MoveGrades, L=Remote, ST=CA, C=US` | **`9618cc53ba5454aa6a214024e34e626aabb17615f98784130d491e27eea029e1`** | `f0d74cb9c87788f406e340de8a86f1f1a941022f` |
| Local build (`c:\chess\movegrades-final\movegrades-v1.0.0.apk`) | 10,340,057 | `ed5bfd87b36d8e0b8913cd2aa2df7e21666f7a1747089010fb291793684ad53c` | `CN=MoveGrades, OU=Mobile, O=MoveGrades, L=India, ST=IN, C=IN` | **`f15086b03b0a9209a3eb45cbc909ecd1c5945f25c4437f82ab25de916093155f`** | `3a83d0051acfa7d8dfbf393e4daaf8c7bc9eec12` |

**Impact:** The signing certificates **do not match**. Users who installed the GitHub Release APK (`9618cc53...`) **cannot** install an in-place update signed with the local keystore (`f15086b0...`) — Android rejects it with `INSTALL_FAILED_UPDATE_INCOMPATIBLE` (requiring uninstall + data loss). You must choose which keystore is canonical before shipping any future update.

### Fact 6 — Licence & Third-Party Notices (**CONFIRMED**)
- `package.json:16` says `"license": "ISC"`.
- Stockfish 19 (`stockfish@19.0.2`, GPL-3.0) is bundled directly in `public/stockfish/stockfish-19-lite-single.{js,wasm}` and inside the APK.
- Missing root files: `LICENSE`, `THIRD_PARTY_NOTICES.md`, `RELEASE.md`, `DECISIONS.md`, `DOMAIN.md`.
- Only a 1-line notice exists in `src/pages/TermsView.tsx:30` (`Stockfish 19 (GPLv3)`).

### Fact 7 — Ads, Privacy & Terms (**CONFIRMED**)
- `src/config/ads.ts`: `useTestAds: true`, Google test IDs active, `androidProdIds` are zeroed placeholders (`ca-app-pub-0000000000000000...`).
- `android/app/src/main/AndroidManifest.xml:14`: uses Google test `APPLICATION_ID` (`ca-app-pub-3940256099942544~3347511713`).
- `public/ads.txt` and `public/app-ads.txt`: commented placeholders pointing to `movegrades.com`.
- `src/pages/PrivacyView.tsx` omits:
  - Direct client-side calls to `api.chess.com` and `lichess.org` when importing/verifying usernames
  - Specific local storage used (`IndexedDB`: `movegrades_db`; `localStorage`: `mg_preferences_v1`, `mg_linked_profiles_v1`, `mg_blunder_bank_v1`, `mg_brilliant_bank_v1`, `mg_last_sync_v1`, `mg_last_interstitial_v1`)
  - In-app `version.json` update check on Android
  - Current pre-launch test-only status of ads and unconfigured Firebase status
- `src/pages/TermsView.tsx` still cites `https://movegrades.com` and lacks third-party/GPL-3.0 attribution links.

### Additional Rule Check — `CAPS2`, Third-Party Branding, Sounds & Rating Labels
- **`CAPS2` references found (must rename to MoveGrades Accuracy):**
  - `index.html:9,13,28,41`
  - `public/manifest.json:5`
  - `src/components/Layout.tsx:30`
  - `src/pages/AnalyzeView.tsx:368,658,676`
  - `src/pages/BenchmarkView.tsx:51,99,102,211` (and surrounding copy)
  - `src/pages/HomeView.tsx:145,153`
  - `src/services/analysisService.ts:44,54,322,535` (comments/docstrings)
- **Third-party board theme name:** `src/config/themes.ts:23-25` has `id: 'chesscom-green'`, `name: 'Chess.com Green/Cream'` (also in `src/types/chess.ts:15` and `firestore.rules:20,189`).
- **Unlabelled rating estimates:** `src/pages/AnalyzeView.tsx:654,672` prints `Game Rating: {whiteEstimatedElo}` / `{blackEstimatedElo}` without labelling it as an estimate (e.g., `Estimated Game Rating`).
- **Sounds (`src/services/soundService.ts`):** Confirmed 100% synthesized via Web Audio API oscillators + Capacitor Haptics. No copied audio files exist.
