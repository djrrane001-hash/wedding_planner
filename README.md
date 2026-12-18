# Clean Vibes wedding planner

A reusable online planning packet for Clean Vibes Entertainment. You make one planner for each couple from the admin page and text or email them their link. They open it on any phone or computer with their wedding date. Everything they type saves live, and you can download any couple's packet as a Word doc to edit or print.

- **Couples' planner:** https://djrrane001-hash.github.io/wedding_planner/
- **Your admin page:** https://djrrane001-hash.github.io/wedding_planner/admin.html

## Change log

### Version 4 — December 18, 2026

**Header**
- The header now reads "Clean Vibes Entertainment · Wedding Music Planner", with capital M and P.

**Wedding party**
- Restored the column layout: a **Bride side** card and a **Groom side** card, each with blank grandparents and parents boxes.
- Below them, a new **More family to introduce** section with **+ Add a pair** for step-parents, godparents and other family. It starts empty.
- Role boxes are now **editable**. Couples can pick from the dropdown arrow or type their own, and change it any time. The "Other" option was removed because it's no longer needed.
- Honor attendants start with two on each side: Maid of honor and Matron of honor, and two Best men.

**Ceremony**
- The buttons are flipped. **"No, just the reception"** is first and selected by default, and **"Yes, play our ceremony"** is on the right.

**General notes**
- Fixed: the Yes button on "Any general notes for this section?" didn't respond. Browsers were holding on to the old version of the page's code. Every file link now carries a version number, so phones and computers load the newest code after each update.
- Added the notes question to **Song requests** and **Do not play**.

**Word doc**
- Shows the extra family pairs, and the song request and do-not-play notes.

### Version 3 — December 18, 2026

**Wedding party**
- **Grandparents** and **Parents** are now pair lists, with the bride's side on the left and the groom's side on the right. Couples can tap **+ Add a pair** for step-parents or more family. The first version's single boxes carry over into the first pair.
- Every box is optional. A side can be left blank, for example 7 bridesmaids and only 3 groomsmen.

**General notes**
- Added the question **"Any general notes for this section?"** with No and Yes buttons. It starts on No. Tapping Yes opens a free-text notes box. It appears in three places:
  - Wedding party introductions
  - Ceremony music (only when the couple said Yes to ceremony music)
  - Reception order of events

**Word doc**
- Shows every grandparent and parent pair.
- Shows each section's general notes under that section, when the couple turned them on.

### Version 2 — December 18, 2026

**Details**
- Added a separate **Venue address** box. The old location box is now **Venue name**.
- **Coordinator phone** and **Expected guests** only accept numbers. Anything else is removed as it's typed.

**Wedding party**
- Each person in a pair now has a **role dropdown**:
  - Bride side: Bridesmaid, Junior bridesmaid, Flower girl.
  - Groom side: Groomsman, Ring bearer, Ring security.
  - Both sides also have "Other (type it)" for a custom role. Roles can be changed at any time.
- The maid/matron of honor and best man boxes are now **lists**:
  - The bride side starts with Maid of honor and Matron of honor, each picked from a dropdown.
  - The groom side starts with two Best men.
  - Couples can add as many as they need and remove any with ×.

**Ceremony**
- Added the question **"Is Clean Vibes playing music for your ceremony?"** with Yes and No buttons. The ceremony music list only shows when the couple picks Yes.
- The ceremony section now sits **above** the reception order of events.

**Reception order of events**
- Added the note: "For estimated times, allow about 5 minutes per moment."
- Every moment now has an optional **YouTube link** box for a specific version of a song, and an optional **notes** line (for example, first dance details).
- Added a **Toasts** list: one name per speaker, in speaking order, with as many as needed.
- Added a **Prayer or blessing** list for who blesses the food.

**Song requests**
- Each song now has separate **Artist**, **Song title** and optional **YouTube link** boxes.
- The lists start with blank rows to fill in: 10 for dinner and general, 10 for dance requests, and 3 for do not play. Couples can add more.

**Word doc**
- Includes the venue address, roles, all honor attendants, toasts, blessing, notes, and clickable song links.
- Ceremony music only appears when the couple said Yes.
- The separate "Print day-of sheet" button was removed. The Word doc is now the printout.

**Behind the scenes**
- Planners created with version 1 still open and keep their answers.

### Version 1 — December 18, 2026
- First release: couple planner with wedding-date PIN, admin page, live saving, Word doc export, and Clean Vibes logo and colors.

## How to update the live site with a new version
1. Unzip the new version.
2. In GitHub, open the **wedding_planner** repository and click **Add file → Upload files**.
3. Drag in **all** the files from the unzipped folder. Files with the same name are replaced.
4. Click **Commit changes**. The site updates in a minute or two. Refresh with Cmd+Shift+R if you still see the old version.

You don't need to change anything in Firebase for version 2.

## Using it for each new client
1. Open your admin page and sign in.
2. Under **New couple**, enter their names and wedding date, then click **Create planner**.
3. Copy the link and text or email it to the couple. They open it with their wedding date.
4. To print or edit a couple's packet, click **Word doc** next to their name. It opens in Microsoft Word, or in Google Docs if you upload it to Google Drive and choose **Open with → Google Docs**.
5. After the wedding, you can delete the planner from the admin page.

## How private it is
Each link contains a random 14-character code that can't be guessed. Only someone with the link can open that couple's planner, and the wedding date is a second check. Only you, signed in, can see the list of all couples, create new planners or delete them.

## First-time setup (already done)
### 1. Firebase (saves the answers)

1. Go to console.firebase.google.com and sign in with a Google account. Click **Create a project** and name it something like `cleanvibes-planner`. You can turn off Google Analytics.
2. On the project home page, click the **Web** icon (`</>`) to add a web app. Name it anything and register it. Firebase then shows a block called `firebaseConfig`. Copy each value into the matching line of **firebase-config.js** in this folder.
3. In the left menu, open **Build → Firestore Database → Create database**. Choose **Production mode** and pick a location near you (for example `us-east1`).
4. Still in Firestore, open the **Rules** tab. Delete what's there and paste in everything from **firestore.rules**. Replace `YOUR_EMAIL_HERE` with the email you'll sign in with, then click **Publish**.
5. Open **Build → Authentication → Get started**. Turn on **Email/Password**. Then go to the **Users** tab, click **Add user**, and enter the email from step 4 plus a password. This is your admin login.

### 2. Your logo

Your logo is already in this folder as **logo.png**, taken from your Google Doc. To use a different one, replace that file and keep the same name.

### 3. GitHub Pages (hosts the website)

1. Sign in at github.com, or create a free account. Click **New repository**, name it `planner`, set it to **Public**, and create it.
2. Click **uploading an existing file** and drag in every file from this folder. Click **Commit changes**.
3. Go to **Settings → Pages**. Under "Build and deployment", choose **Deploy from a branch**, then **main** and **/(root)**, and click **Save**. After a minute or two your site is live at `https://YOUR-GITHUB-NAME.github.io/planner/`.
4. Back in Firebase, go to **Authentication → Settings → Authorized domains → Add domain** and add `YOUR-GITHUB-NAME.github.io`.

### Using it for each new client

1. Open `https://YOUR-GITHUB-NAME.github.io/planner/admin.html` and sign in.
2. Under **New couple**, enter their names and wedding date, then click **Create planner**.
3. Copy the link it gives you and text or email it to the couple. They open it with their wedding date.
4. To print or edit a couple's packet, click **Word doc** next to their name on the admin page (or **Download Word doc** inside their planner). It opens in Microsoft Word, or in Google Docs if you upload it to Google Drive and choose **Open with → Google Docs**.
5. Your admin page lists every couple, how much of their packet is filled in, and an **Open** button. From inside a planner, **Print day-of sheet** gives you the printable version for the wedding day.
6. After the wedding, you can delete the planner from the admin page.

### How private it is

Each link contains a random 14-character code that can't be guessed. Only someone with the link can open that couple's planner. The wedding date is a second check on top of that. Only you, signed in, can see the list of all couples, create new planners or delete them.
