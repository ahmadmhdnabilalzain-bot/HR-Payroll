# Releasing MubinFlow to the App Store and Google Play

This is the owner's guide. It is written in plain words. Nothing here
has been submitted yet.

## 1. Accounts you need

| Account | What it is for |
|---------|----------------|
| Apple Developer Programme | Publishing to the App Store, TestFlight |
| Google Play Console | Publishing to Google Play, testing tracks |
| Expo EAS account | Cloud builds and store submission |

Fees: check the current fee on each provider's page. Do not rely on
any figure written in this repository. Both stores may ask for proof of
identity or a business registration, which can take days.

## 2. Identifiers to replace

The repository holds placeholders only. Replace them before building.

- iOS bundle identifier: `ios.bundleIdentifier` in `app.json`
  (now `com.example.mubinflow`). Use one you own, such as a reversed
  domain name. It cannot be changed after the first release.
- Android package: `android.package` in `app.json` (now
  `com.example.mubinflow`). Same rule.
- EAS project id: run `eas init`. It adds `extra.eas.projectId` to
  `app.json`. It is left out on purpose.
- Apple team id and App Store Connect app id: fill in the
  `submit.production.ios` block in `eas.json` (empty now).
- Google service account key: fill in `submit.production.android`
  in `eas.json`. Never commit the key file.

## 3. Assets and store details you need

- Icons: the placeholders in `apps/mobile/assets` are plain. Replace
  them with final artwork (icon 1024 by 1024, adaptive icon, splash).
- Screenshots for each device size the stores list at the time you
  submit (iPhone sizes, and phone sizes for Android).
- Google Play feature graphic.
- Privacy policy URL and support URL, both live on the public web.
- Age rating questionnaire answers (both stores).
- Apple "App Privacy" and Google "Data safety" answers.

What to say about data: the demo build uses fictional people and
fictional companies only. It stores a few settings on the device (for
example the chosen language and the last demo user). It does not collect
real personal data, show adverts or track users. It does not send data
to any server. When a live build talks to real servers, redo these
answers and the privacy policy.

## 4. Notes for the reviewers

Paste something like this into the review notes:

- This is a demonstration build. Sign in with one of the named
  fictional people on the first screen. There are no real accounts and
  no password to give.
- Face ID or fingerprint is optional. It only unlocks the app on the
  device. The biometric data never leaves the operating system.
- Notifications are local reminders (for example, a pending approval).
  No remote push is used in this build.
- There are no purchases, subscriptions or advertising.
- All people, companies and amounts shown are fictional.

## 5. Build and submit

Install the tools once: `npm install -g eas-cli`, then `eas login`.
Run these from `apps/mobile`.

1. `eas init` (creates the project id).
2. `eas build --profile preview --platform all` for test builds.
3. `eas build --profile production --platform all` for store builds.
   The build number goes up by itself (`autoIncrement`).
4. `eas submit --platform ios --profile production`
   - The build lands in App Store Connect and then TestFlight.
   - Add testers in TestFlight, install, and test.
   - When happy, pick the build for a release and send it for review.
5. `eas submit --platform android --profile production`
   - Create the app in Play Console first. The first upload may need
     to be done by hand.
   - Put the build on the internal testing track, add tester emails,
     and test.
   - Then promote to closed, open or production when ready.

## 6. Pre-submission checklist

- [ ] Identifiers replaced and EAS project created
- [ ] Final icons and splash in place
- [ ] Screenshots for each required device size
- [ ] Feature graphic uploaded (Google Play)
- [ ] Privacy policy and support URLs live
- [ ] Age rating, App Privacy and Data safety answered
- [ ] Review notes pasted in
- [ ] Tested through TestFlight and internal testing on real devices
- [ ] Web export and tests pass (see section 8)
- [ ] Wording on the website matches section 7

## 7. What you must not claim

- No store ratings or review scores.
- No claim of approval before a store has approved the app.
- No date for release.
- No compliance or certification claims about the app or the stores.
- Never say "available now" until it is live in both stores.

Use this wording: "Native iOS and Android apps, on the App Store and
Google Play, are coming." (LEDGER 24cz.)

## 8. What is verified here, and what is not

Verified in this repository:

- The web export builds (`pnpm --filter @payroll/mobile export:web`).
- Unit tests and the smoke script pass.
- Type checks pass.

Not verified:

- No iOS simulator, Android emulator or real device was available.
- Face ID, fingerprint and notification prompts are untested on
  hardware.
- Store builds with `eas build` have not been run.

A real-device pass on at least one iPhone and one Android phone is still
needed before submitting.
