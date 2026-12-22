# NA Susquehanna

An Android app for finding NA meetings in the Susquehanna Area: Harford and Cecil counties in Maryland, plus a few just over the Pennsylvania line.

**[Download the latest APK](https://github.com/woodlandwhitt/nasusquehanna/releases/latest/download/NA-Susquehanna.apk)**, open it on your phone, and allow installs from your browser when Android asks.

## What it does

- **Today**: clean time and the next key tag, your next meeting, goals, the day's readings, and people to call.
- **Help now**: the helpline, your call list, meetings starting soon, and guided help for a craving, in one place.
- **Meetings**: by day or the whole week, as a list or a map, with search, filters, closest first, saved meetings, and meetings added in the last 30 days. Check in when you get there.
- **Readings**: A Spiritual Principle a Day and Just for Today, with adjustable text size.
- **Meditate**: guided sessions, breathing rhythms, a daily thought and a silent timer, with an optional voice and background sounds.
- **Journal**: notes with writing prompts, goals (daily, number or checklist), and a log of the meetings you went to. It can be locked with the phone's fingerprint, face or PIN.
- **Alerts**: before saved meetings, when a meeting is added or a saved one changes, a daily reading, daily goals, and clean time milestones.

The meeting list, journal and meditations work offline. The app also saves the day's two NA readings in the background, so they are usually there without a signal too.

Notes, goals and everything else personal stay on the phone. Uninstalling the app erases them, so use Settings, Save a backup first.

## Where things come from

| What | Source |
| --- | --- |
| Meetings | The Free State Region's BMLT server, the same feed susqna.org uses |
| Just for Today, Spiritual Principle a Day | Loaded live from jft.na.org and spad.na.org |
| Meditations and journal prompts | Written for this app; not NA literature |
| Map | OpenFreeMap and OpenStreetMap |

The two readings are copyright NA World Services, Inc. Their text is not stored in this repository, and it should stay that way.

This is an independent app. It is not an official product of NA World Services or the Susquehanna Area.

## Building

Every push to `main` runs **Build APK** (`.github/workflows/build-apk.yml`), which tests the app, builds it, and updates the download link above. To run it by hand, open Actions, then Build APK, then Run workflow.

On your own machine you need Node 24, JDK 21 and the Android SDK:

```sh
npm ci
npm run seed    # saves the current meeting list into the app
npm run sync    # builds the web app and copies it into android/
cd android && ./gradlew assembleRelease
```

`npm run dev` opens the app in a browser. `npm test` runs the tests.

## Signing

Android installs an update over an old copy only when both are signed with the same key. Without your own key, the workflow makes a test key and keeps it in the Actions cache. GitHub clears caches that go unused for a week, and after that people have to uninstall before updating, which erases their clean date, journal and saved meetings unless they saved a backup.

Before sharing the app widely, make a permanent key:

```sh
keytool -genkeypair -keystore release.jks -alias na -keyalg RSA -keysize 2048 -validity 10000
base64 -w0 release.jks
```

Then add these under Settings, Secrets and variables, Actions: `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`. Keep a backup of `release.jks`. Never commit it.

## Finding your way around

- `src/lib/config.ts`: the meeting server, area number, helpline and links
- `src/screens/`: the tabs, the map and settings
- `src/lib/journal.ts`: notes, goals and the meeting log
- `src/lib/sessions.ts`: the meditation scripts and breathing rhythms
- `src/lib/sound.ts`: background sounds, made on the phone
- `src/lib/notify.ts`: scheduled alerts
- `android/.../MeetingWatchWorker.java`: checks for new meetings while the app is closed
- `android/.../PhoneExtrasPlugin.java`: journal lock, spoken meditations, and keeping the screen on
