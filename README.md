# FIELDER for Android

Official Android Trusted Web Activity package for [FIELDER](https://fielder.cc.cd).

## Live content updates

The Android shell opens the live FIELDER website from `https://fielder.cc.cd`. Music pages, account features, reviews, ratings, lists, profile changes, and normal website releases are delivered by the live site. Users do **not** need to download a new APK for ordinary website updates.

A new Android package is required only when the native TWA shell, package metadata, signing identity, or Android integration changes.

## Native Android integrations

- Verified Trusted Web Activity and Digital Asset Links.
- Android share target for sharing music titles and links into FIELDER.
- Launcher shortcuts to Lists, Members, and Reviews.
- Root-scoped service worker with network-first navigation and an offline fallback.
- Dedicated FIELDER launcher artwork supplied by the project owner.

## Build and release

The GitHub Actions workflow builds a signed APK using Bubblewrap. The upload keystore is stored only in GitHub Actions secrets and a protected local backup; it must never be committed.

Run the **Build FIELDER Android APK** workflow manually to create a new native release. The workflow publishes the APK and generated `assetlinks.json` as a GitHub Release.

## Package identity

- Application ID: `cc.fielder.app`
- Store name: `FIELDER`
- Website: `https://fielder.cc.cd`
- Android release line: `1.0.x`

FIELDER is a social music diary, not a music-streaming or playback app.
