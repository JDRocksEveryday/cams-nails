# Cam's Nails 💅

A pretty client book that lives on one iPhone. It works without internet, and there are no accounts, passwords or monthly costs.

**Where things are kept:** clients, notes, appointments and photos are saved only on the phone. GitHub holds the empty app. Never upload a backup file or client photos to GitHub.

## Put it online (GitHub Pages, free)

1. Go to **github.com** and sign in. Click **+** at the top right, then **New repository**.
2. Name it `cams-nails`, choose **Public**, and click **Create repository**.
3. Click **uploading an existing file**.
4. In Finder, open **Home › Claude › cams-nails** and drag these onto the page:
   - `index.html`, `styles.css`, `config.js`, `sw.js`, `manifest.webmanifest`, `README.md`
   - the `js`, `icons` and `reminders` folders
5. Wait for them all to finish, then click **Commit changes**.
6. Click **Settings**, then **Pages** on the left. Under **Branch**, pick **main** and **/ (root)**, then **Save**.
7. Wait a minute or two and refresh. Your link is `https://YOUR-GITHUB-NAME.github.io/cams-nails/`.

## Put it on Camryn's iPhone

1. Open the link in **Safari**.
2. Tap **Share** (the square with an arrow). If you don't see it, tap **•••** first.
3. Tap **Add to Home Screen**, then **Add**.
4. Close Safari and **always open the app from its icon**. Clients added in Safari don't show up in the icon's app.
5. Use a passcode on the phone. The app has no lock of its own.

## First steps

1. **Settings (⚙︎):** add the tip brand.
2. **Clients › +:** add a client. Only the name is needed. Tap **Save + tip sizes** to do their fingers next.
3. **+ at the bottom:** book an appointment. Pick **Just asked** if it isn't for sure yet.
4. **After the appointment:** tap **Finish up** to add the photo, details and next fill date.
5. **Calendar › My next 2 weeks:** mark days Open, Off or TBD, then tap **Copy my open times** to paste into a text.

The app never sends texts or reminders to clients. It writes the message, and Camryn pastes it into Messages.

## Back up once a month

The phone has the only copy, so this matters. **Deleting the app from the Home Screen can delete every client.**

The Today screen asks for the first backup after a week, then once a month.

1. Tap **Back up now** (or **Settings › Back up everything**), then **Get it ready**.
2. Tap **Save the file**, then **Save to Files**, and choose **iCloud Drive**.
3. Tap **Yes, it saved**. That starts the next month's countdown.

Keep the file private: it holds client details, private notes and photos.

**Calendar nudges:** in Settings, tap **Add it to my iPhone calendar** for the monthly backup and for the weekly schedule. If that doesn't open, make a repeating event in the Calendar app.

**New phone, or something went wrong:** open **Settings › Bring back a backup** and choose the `.zip` file. It replaces everything in the app with what's in the backup.

**Just the photos:** use **Settings › Download client photos**. They come sorted into a folder for each client.

## Changing things

- Names, colors, services and usual times are all in `config.js`.
- After changing any file, also open `sw.js` and raise `VERSION` by one. Upload both with **Add file › Upload files**.
- Close and reopen the app once or twice to see the change. Updating doesn't touch her clients.

## How it's made

Plain HTML, CSS and JavaScript, with nothing to install. Data is in the phone's IndexedDB, in `js/store.js`. There are no keys or secrets. The only outside request is to Google Fonts for the two fonts.

This version replaced an earlier plan with a Supabase backend, client links and online requests, so the app would keep working with no service to pause or break.
