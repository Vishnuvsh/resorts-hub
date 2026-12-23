# Malabar Haven

A Kerala resort directory for finding group stays, comparing a shortlist and sending availability inquiries to property owners.

## Run locally

Use Node.js 24 and open PowerShell in the `resorts-hub` folder.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open the localhost URL printed by Vite. Subsequent starts need only `npm.cmd run dev`.

## Verify a release

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run build
npm.cmd run preview
```

The lint command runs strict TypeScript checks and parses the Firestore and Storage rules. The build writes the static site to `dist`. Resort detail links use hash routes and work on static hosts.

To exercise the Firestore rules with test accounts, run the following with the Firebase CLI and Java 21 installed. The integration test connects to a loopback emulator using a dedicated demo project.

```powershell
firebase emulators:exec --only firestore --project demo-malabar-haven --config firebase.emulator.json "npm.cmd run test:firestore"
```

## Connected services

- The Firebase web settings and named Firestore database are in `firebase-applet-config.json`. If using another database, update its name in `firebase.json` as well. Configure Google sign-in and the site's authorized domain in the intended Firebase project.
- Apply `firestore.rules` and `storage.rules` to the intended database and bucket before releasing the client. Curated catalog import requires a verified account with an admin custom claim or an `admins/{uid}` document created by a trusted administrator.
- To enable the interactive map, copy `.env.example` to `.env.local` and set the Maps browser key before building. Directions links also work with an empty key.
- Signed-in travelers can send inquiries to published listings. Other inquiries are drafts stored on the current device. Room estimates use the selected category's nightly rate and capacity. Hosts confirm dates, taxes and final prices.
