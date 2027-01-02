# Publishing Daily Tithi to Google Play Store (Trusted Web Activity / TWA)

Daily Tithi (`https://dailytithi.com`) is pre-configured as an installable standalone PWA targeting `/calendar?source=pwa` with verified icons (`192x192`, `512x512`, and `maskable`), a service worker, and complete manifest metadata.

## 1. Prerequisites

- Node.js 20+
- Java JDK 17 (`JAVA_HOME` configured)
- Android SDK command-line tools (`sdkmanager`, `build-tools`, `apksigner`)
- Google Play Console Developer account

## 2. Initialize & Build the Android TWA Project with Bubblewrap

```powershell
npm install -g @bubblewrap/cli
mkdir C:\twa-dailytithi
cd C:\twa-dailytithi

bubblewrap init --manifest="https://dailytithi.com/manifest.webmanifest"
```

When prompted by Bubblewrap:
- **Package ID:** e.g. `com.dailytithi.app`
- **Host:** `dailytithi.com`
- **Start URL:** `/calendar?source=pwa`
- **Display mode:** `standalone`
- **Signing key:** Generate a new upload keystore or specify your Play App Signing keystore path (store the `.keystore` file and passwords outside Git in a secure vault).

Build the signed Android App Bundle (`.aab`):

```powershell
bubblewrap build
```

## 3. Configure Digital Asset Links (`assetlinks.json`)

To remove the browser address bar inside your TWA on Android, Google Play requires a verified Digital Asset Links file served at `https://dailytithi.com/.well-known/assetlinks.json`.

1. Obtain your **real SHA-256 certificate fingerprint** from **Google Play Console → Setup → App Integrity → App signing key certificate** (and/or local `keytool -list -v -keystore android.keystore` for testing).
2. Create `public/.well-known/assetlinks.json` using that real SHA-256 value:

```json
[
  {
    "relation": ["delegate_permission/common.handle_all_urls"],
    "target": {
      "namespace": "android_app",
      "package_name": "com.dailytithi.app",
      "sha256_cert_fingerprints": [
        "<REPLACE_WITH_YOUR_REAL_PLAY_SIGNING_SHA256_FINGERPRINT>"
      ]
    }
  }
]
```

> **Important:** Never commit placeholder or fabricated SHA-256 fingerprints to production `public/.well-known/assetlinks.json`. Verify with Google's Asset Links tester or `https://dailytithi.com/.well-known/assetlinks.json` after deploying.
