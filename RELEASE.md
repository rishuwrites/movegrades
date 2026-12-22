# MoveGrades Android Release Runbook

> **Current status:** Release building is **PAUSED** until you identify and confirm which signing keystore is canonical. Do **not** publish `v1.0.1` until you complete Section 1 below.

- **Next planned release:** `v1.0.1` (`versionCode 2`)
- **Current repo state (`android/app/build.gradle:16-17`):** `versionCode 1`, `versionName "1.0.0"` (NOT bumped yet)
- **Current repo state (`src/components/Layout.tsx`):** Reads native `versionCode` / `versionName` dynamically via `@capacitor/app` (`App.getInfo()`) with a safe fallback of `1` / `1.0.0`. After installing or updating `@capacitor/app`, run `npx cap sync android` before building Android.
- **Package ID:** `com.movegrades.app` (`minSdk 23`, `targetSdk 35`)

---

## 1. Signing Certificate Mismatch — Check Which Keystore You Hold

The Step 0 audit compared the **public** signing certificates inside the two existing `v1.0.0` APKs (without reading any keystore):

| APK | File SHA-256 | Signer DN | Cert SHA-256 | Cert SHA-1 |
| --- | --- | --- | --- | --- |
| **Option A — GitHub Release `v1.0.0`** | `b6347e2a...1640ea` (`10,164,815` B) | `CN=MoveGrades, OU=Mobile, O=MoveGrades, L=Remote, ST=CA, C=US` | `9618cc53ba5454aa6a214024e34e626aabb17615f98784130d491e27eea029e1` | `f0d74cb9c87788f406e340de8a86f1f1a941022f` |
| **Option B — Local built APK** | `ed5bfd87...ad53c` (`10,340,057` B) | `CN=MoveGrades, OU=Mobile, O=MoveGrades, L=India, ST=IN, C=IN` | `f15086b03b0a9209a3eb45cbc909ecd1c5945f25c4437f82ab25de916093155f` | `3a83d0051acfa7d8dfbf393e4daaf8c7bc9eec12` |

### What each option means
- **Option A (`9618cc53...`):** Existing users who downloaded `v1.0.0` from **GitHub Releases** can update **in place** without uninstalling or losing data. Only possible if you still hold the private keystore with cert `9618cc53...`.
- **Option B (`f15086b0...`):** Matches the APK currently installed on your local test phone (Redmi 13 5G). Existing users who downloaded from **GitHub Releases** will see `INSTALL_FAILED_UPDATE_INCOMPATIBLE` and **must uninstall first** (wiping local games, Blunder Bank, and preferences unless they export JSON first).

### Commands to identify your keystore (run locally yourself)
Run these in **PowerShell** on your own machine. `keytool` will prompt for your password interactively — **never paste passwords, `.jks` files, or `keystore.properties` into chat or git.**

```powershell
# 1. Inspect the fingerprint of a keystore file (replace path and alias if different)
$keytool = "C:\Program Files\Android\Android Studio\jbr\bin\keytool.exe"
& $keytool -list -v -keystore android\movegrades-release.jks

# 2. If you have a second backup keystore elsewhere (e.g. from the machine that built Option A):
& $keytool -list -v -keystore C:\path\to\other-backup.jks
```

Compare the printed `SHA256:` (with colons removed, lowercased) against the two digests above:
- Matches `9618cc53...` → **Option A**
- Matches `f15086b0...` → **Option B**

To verify any already-built APK's certificate (no password needed):
```powershell
$apksigner = (Get-ChildItem "$env:LOCALAPPDATA\Android\Sdk\build-tools" -Recurse -Filter "apksigner.bat" | Sort-Object FullName -Descending | Select-Object -First 1).FullName
& $apksigner verify --print-certs path\to\movegrades-v1.0.1.apk
```

---

## 2. User Data Backup & Restore Check (CRITICAL if Switching Keys)

Audit finding in `src/pages/SettingsView.tsx` and `src/services/storageService.ts`:
- **Export IS implemented:** `Settings → Your Data & Legal → Export My Data (JSON)` calls `storageService.exportAllUserData()` and downloads a JSON file containing `preferences`, `linkedProfiles`, `blunderBank`, `brilliantBank`, and `analyses`.
- **Import / Restore is NOT implemented yet:** There is currently **no** `importAllUserData()` or "Restore Backup (JSON)" button in `SettingsView.tsx`.

**Recommendation before any key-switch release:** Add a small **Import / Restore Backup (JSON)** button next to Export in `SettingsView.tsx` that validates the schema, merges or restores `preferences`, `linkedProfiles`, `blunderBank`, `brilliantBank`, and `analyses`, and reports how many games/puzzles were restored. That way users affected by a signing-key change can back up on `v1.0.0`, reinstall `v1.0.1`, and restore safely.

---

## 3. How and When to Bump `versionCode` and `versionName`

Do **not** bump silently. Only bump right before building the next release (after choosing the canonical keystore):

1. **`android/app/build.gradle` (lines 16–17):**
   - `versionCode`: integer, **must strictly increase** for every release (`1` → `2` for `v1.0.1`). Android refuses to install an APK with a lower or equal `versionCode`.
   - `versionName`: display string matching the release tag (`"1.0.0"` → `"1.0.1"`).
2. **`@capacitor/app` (`App.getInfo()`):**
   - `Layout.tsx` reads `versionCode` and `versionName` directly from Android at runtime via `App.getInfo()` (safe fallback `1` / `1.0.0`). Always run `npx cap sync android` after adding/updating Capacitor plugins.
3. **Rule of thumb:** Bump `versionCode` on **every** distributable APK build (even hotfixes). Never reuse a `versionCode`.

---

## 4. Documented Release Routine (for `v1.0.1` / `versionCode 2`)

Run **only after** confirming Section 1 and deciding on the backup/restore feature in Section 2:

```powershell
# 1. Run quality checks
npx tsc --noEmit
npm run lint
npm test
npm run build

# 2. Sync Capacitor web assets into Android project
npx cap sync android

# 3. Build signed release APK using JDK 21
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
Set-Location android
.\gradlew.bat assembleRelease
Set-Location ..

# 4. Copy release APK with versioned name
Copy-Item android\app\build\outputs\apk\release\app-release.apk movegrades-v1.0.1.apk

# 5. Verify package, SDK versions, and signing certificate
$apksigner = (Get-ChildItem "$env:LOCALAPPDATA\Android\Sdk\build-tools" -Recurse -Filter "apksigner.bat" | Sort-Object FullName -Descending | Select-Object -First 1).FullName
& $apksigner verify --print-certs movegrades-v1.0.1.apk

# 6. Generate public/version.json from the actual APK binary
node scripts/make-version-json.mjs `
  --apk movegrades-v1.0.1.apk `
  --version 1.0.1 `
  --versionCode 2 `
  --url https://github.com/rishuwrites/movegrades/releases/download/v1.0.1/movegrades-v1.0.1.apk `
  --notes "Describe changes clearly here"
```

7. Test in-place upgrade over the previous release on a real Android device (`adb install -r movegrades-v1.0.1.apk`) and inspect logcat for crashes.
8. Create a **draft** GitHub Release tagged `v1.0.1`, attach `movegrades-v1.0.1.apk`, paste the SHA-256 from `public/version.json`, and publish only after final approval.
9. Commit and merge `public/version.json` to `main` **after** the GitHub Release asset is live (otherwise Android clients checking `raw.githubusercontent.com/.../main/public/version.json` will see a dead download URL).
