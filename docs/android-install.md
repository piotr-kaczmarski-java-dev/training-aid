# Install & test on Android

## Install the released app

1. Open the GitHub Pages URL (`https://<user>.github.io/training-aid/`) in **Chrome** on the phone.
2. Menu ⋮ → **Install app** (or "Add to Home screen"). It opens full-screen, works offline.
3. First time: **Data → Restore from file** with your personal backup (kept outside the repo).
4. Updates: when a new version is deployed, an **Update** bar appears in the app — tap it.

## Test a local build before pushing

```bash
npm run dev          # prints a Network URL, e.g. http://192.168.1.20:5173
```

Open the Network URL on the phone (same Wi-Fi). Notes:
- The dev server has no service worker; install/offline/notifications need HTTPS → test those on Pages, or
  `npm run build && npm run preview` + Chrome's `chrome://inspect` port forwarding (localhost counts as secure).
- Remote debugging: enable USB debugging on the phone, open `chrome://inspect` on the PC.

## What to check on the phone

- Rest timer: tick a set, lock the screen, wait → vibration/sound (notification if enabled in Settings).
- Screen stays on during a workout (Settings → keep screen on).
- Comma decimals on the keyboard (`7,5`).
- Kill Chrome mid-workout, reopen → session and timer are restored.
