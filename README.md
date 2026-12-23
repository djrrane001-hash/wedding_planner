# Clean Vibes wedding planner

A reusable online planning packet for Clean Vibes Entertainment. You make one planner for each couple from the admin page and text or email them their link. They open it on any phone or computer with their wedding date. Everything they type saves live, and you can download any couple's packet as a Word doc to edit or print.

- **Couples' planner:** https://djrrane001-hash.github.io/wedding_planner/
- **Your admin page:** https://djrrane001-hash.github.io/wedding_planner/admin.html

## Change log

### Version 20 — December 23, 2026

**Word doc layout**
- The **Introductions** section now always starts at the top of page 2. Page 1 holds the logo, title, details, and the Ceremony music and Cocktail hour sections when they're Yes.
- If **both** ceremony music and cocktail hour are Yes, the logo is printed a little smaller so everything still fits on page 1 and Introductions stays on page 2.
- Bottom margin increased from 0.75 inch to **0.9 inch** (top stays 0.75 inch).

**Files that changed:** word.js

### Version 19 — December 23, 2026

**Word doc printing: page size and margins**
- Found the cause of the cut-off logo: the Word doc was set up on **A4** paper (the international size), not US Letter, and its tables were slightly wider than the page. Printing that on Letter paper shifts and clips things at the top and bottom.
- The doc is now **US Letter** with **0.75 inch** top and bottom margins (it was 0.5 inch, too close to where many printers can't print) and tables that fit inside the margins.

**Files that changed:** word.js

### Version 18 — December 23, 2026

**Wedding party introductions**
- The **Special notes** box moved up, above "More family to introduce".

**Toasts (prayer / blessing removed)**
- Removed the "Prayer or blessing over the food" box (planner and Word doc).
- Added the question **"Do you want to open it up to guests?"** (defaults to No). On Yes they choose **Number of guests** or **Amount of time** and type the number (guests, or minutes). The Word doc shows "Open to guests: Yes, up to 6 guests" or "about 10 minutes".

**Bottom of the planner**
- Removed "Once you've filled this in, we'll go over it together before the big day."
- The **We're finished** button now sits under "Done filling in everything you want to? …". Under the button it says: "We'll let Clean Vibes Entertainment know you've finished, and we'll go over it together before the big day."

**Email when a couple taps We're finished**
- New file **notify-config.js**. Tapping We're finished sends an email to cleanvibesent@gmail.com with the couple's name and a link to their planner (no more than one email per 10 minutes per planner; un-finishing never emails).
- **Setup is done:** the access key is already in notify-config.js. (To redo it: go to web3forms.com, enter cleanvibesent@gmail.com, and they email you a free access key. Paste it between the quotes in notify-config.js and upload that file. If the quotes are empty, nothing is emailed; the red Finished tag on the admin page works either way.)

**Files that changed:** index.html, planner.js, word.js, admin.html, **notify-config.js (new)**

### Version 17 — December 23, 2026

**Filled-in percentage is fairer**
- When a couple removes a row with the **×**, the percentage now aims at one fewer. For example, if they only need 8 reception moments and remove the other 7, or remove 5 dinner song rows, they can still reach 100%. This applies to wedding party pairs (target 4), reception moments (10), dinner songs (10), dance songs (10) and ceremony songs (5, only if ceremony music is Yes).
- Dinner and dance lists always show 10 boxes, so for those two the removals are counted behind the scenes (saved as cut_dinner and cut_dance).

**New "We're finished" button**
- At the bottom of the planner. Tapping it sets the planner to **100%** and the button turns red and says "Marked as finished ✓". Tap it again to undo. They can keep editing either way.
- On the admin page a couple who tapped it shows a red **Finished** tag next to their percentage.

**Files that changed:** index.html, planner.js, style.css, word.js, admin.js, admin.html

### Version 16 — December 23, 2026

**New section order (planner page and Word doc)**
Details → Ceremony music → **Cocktail hour (new)** → Wedding party introductions → Reception order of events → Music vibe → Reception song requests → Do not play. The menu bar follows the same order.

**New: Cocktail hour**
- Asks "Will there be a cocktail hour with music?" Defaults to **No**.
- If Yes: pick the music styles (plus an "other" box), two **playlist** boxes (Spotify, YouTube or iTunes links), and a second question, "Do you have a specific song request?" (defaults to **No**).
- If that is Yes: a cocktail hour song list (artist, song title, YouTube link) with 5 blank rows and an "Add a song" button.
- A special notes box at the bottom. Everything shows in the Word doc when the answer is Yes.
- The cocktail hour is **not** counted in the filled-in percentage yet.

**Special notes instead of "general notes?" questions**
- Removed the "Any general notes for this section? No / Yes" questions everywhere. Each section now just has a **Special notes** box that is always showing (Ceremony and Cocktail hour show theirs once the answer is Yes). Notes already typed are kept. Notes show in the Word doc as "Special notes".

**Song requests**
- Section renamed **Reception song requests**. "Dinner & general" is now just **Dinner list**.
- **Do not play** has no YouTube link box any more (planner and Word doc).

**Admin page on a phone**
- Each couple is now a card: name, wedding date, filled in and last change on top, and the buttons in a grid along the **bottom** of the card instead of down the side.

**Files that changed:** index.html, planner.js, style.css, word.js, admin.js, admin.html

### Version 15 — December 18, 2026

**Song requests**
- Removed the up and down arrows from the **dinner**, **dance** and **Do not play** song rows, since those songs aren't ranked. The × to remove a song is still there. The reception order and ceremony keep their arrows.

**Only file that changed:** planner.js

### Version 14 — December 18, 2026

**"Filled in" percentage now counts more**
- It now counts 44 things instead of 15 (49 when ceremony music is "Yes"):
  - **Details (5):** start time, end time, venue name, venue address, event coordinator.
  - **Music vibe (2):** dinner music, dance music.
  - **Wedding party (3 + 4):** parents, honor attendants, announcement box, plus up to **4 wedding party pairs** (each pair with a name counts once).
  - **Reception order (10):** each of the first **10 moments** counts when it has a time **and** a song or YouTube link. Toasts and Dinner / prayer only need a time, since they usually have no song.
  - **Song requests (20):** up to **10 dinner songs** and **10 dance songs** (each row with an artist, title or link counts once).
  - **Ceremony music (5, only if they pick Yes):** the first **5 ceremony moments** count when they have a song or link. If they pick No, none of these count and the percentage isn't affected.
- Still not counted: couple names, date, expected guests, coordinator phone, grandparents, extra family, toasts, blessing, do not play, notes boxes.
- The new percentage appears in both the couple's planner and your admin page. Existing couples' percentages will drop because there is more to fill in.

### Version 13 — December 18, 2026

**Last change column**
- The **Last change** column now always shows the exact date and time of the couple's last change (for example "Dec 18 · 12:35 PM", no year, to save space), even if it was 10 days ago. The "Active now" label is gone. A couple who hasn't changed anything yet shows "No changes yet".

### Version 12 — December 18, 2026

**Time boxes (phone only)**
- Empty time boxes now show a small clock and the word "Time" so people know that's where the time goes. This applies to the reception order and to the start and end time in the details. The hint disappears as soon as a time is picked. Computer screens are unchanged.

### Version 11 — December 18, 2026

**Lock a couple's planner (admin page)**
- Added a **Lock** button next to each couple. When locked, a red "Locked" tag shows by their name. The couple can still open the planner, look through it and download the Word doc, but every box and button is turned off and a red bar at the top says it's locked. Tap **Unlock** to turn editing back on.
- The lock is enforced by the database too (see **firestore.rules**), not just on the screen, so nobody can sneak a change in while it's locked. **You must publish the new rules for this to work** (steps below).

**Last change column (admin page)**
- Added a **Last change** column. It shows a green **Active now** if the couple changed something in the last 5 minutes. Otherwise it shows the date and time of their last change ("Today · 12:35 PM" or "Dec 12, 2026 · 4:10 PM"). A new couple shows "No changes yet". Planners made before this version show "No changes yet" until the couple edits something.

**Cleaner link**
- Links are built from whatever address the admin page is opened at. Once your own web address is connected (see "Use your own web address" at the bottom), open the admin page from that address and every link and message will use it.

**Publish the new rules (one time)**
Firebase console → Firestore Database → Rules → replace everything with **firestore.rules** from this folder → Publish.

### Version 10 — December 18, 2026

**Section menu**
- The menu bar (Details, Music vibe, Wedding party and so on) now lines up with the page content on wide screens instead of starting at the far left edge.

**Word doc header**
- The logo is twice as big.
- The words "Clean Vibes Entertainment" were removed, since the logo already says it. The title is now just **Wedding Day Sheet**, centered and 6 points bigger (23 pt).

**Details layout (computers only)**
- The Details section now fits on two lines instead of three. Start time, End time and Expected guests take about half the width of the other boxes. Phones are unchanged.

**Progress bar**
- New couples now start at **0%**. The names and wedding date you enter when you create a planner no longer count toward it, so the bar only measures what the couple fills in. The end time now counts instead.

**Admin page: ready-to-send message**
- The message also tells couples they can share the link with their partner or wedding coordinator, and that anyone with the link can make changes once they enter the wedding date.
- After you create a planner, the pink box still says "Planner made for [couple]". Below that is now a finished message to the couple with a **Copy message** button, ready to paste into a text or email with no edits:

  > Hi [couple]!
  >
  > Thank you for choosing Clean Vibes Entertainment for your DJ services! We've prepared your wedding music planner, where you can share your music picks, the order of events and your wedding party introductions with us. Here's your link:
  > [their link]
  >
  > To open it, use your wedding date ([date]).
  >
  > Feel free to share this link with your partner or your wedding coordinator. Anyone with the link can open the planner and make changes, as long as they enter your wedding date.
  >
  > You can fill it in on your phone or computer, and everything saves as you type, so you can come back and make changes anytime. We'll go over it together before your big day. Reach out if you have any questions!
  >
  > Clean Vibes Entertainment

### Version 9 — December 18, 2026

These changes apply to **phones only**. The computer layout is unchanged.

**Time boxes**
- Fixed the reception start-time boxes running past their border on iPhones. Safari gives time and date boxes a fixed built-in width, and they now shrink to fit their space. The date and time boxes in Details and on the sign-in screen get the same fix.

**Header**
- The logo is centered.
- "Wedding Music Planner" moves to its own line under "Clean Vibes Entertainment".
- The whole header is centered: the couple's names, date, countdown, progress bar and saved status.

### Version 8 — December 18, 2026

**Planner**
- Added an **End time** box next to Start time. The header shows both, for example "3:30 PM – 11:30 PM".

**Word doc**
- The logo, the title line and the couple's names are centered. The title line now reads "Clean Vibes Entertainment · Wedding Day Sheet" and is 6 points bigger.
- The details table is four even columns, two items per line, and the labels match the planner:
  - Event date | Start – end time
  - Venue name | Venue address
  - Event coordinator | Coordinator phone
  - Expected guests | Ceremony music
- Reception order: the Moment and Time columns are wider, so a time always fits on one line, and the Artist / song column is narrower.
- Dinner & general, Dance requests and Do not play are now tables with **#, Artist, Song title, YouTube** columns. The YouTube column shows a short clickable **Link** instead of the long address. Song links in the reception and ceremony tables do the same.
- Every table has fixed column widths, so it looks the same in Word and Google Docs.

### Version 7 — December 18, 2026

**Reception order of events: quicker times**
- When a couple taps an **empty** start-time box, it fills in 5 minutes after the last time above it. If step 1 is 3:30, tapping step 2 gives 3:35. They can still change it.
- It looks past blank steps. If steps 2 and 3 are empty, tapping step 4 still counts from step 1.
- It never changes a time that's already filled in.
- Changing an earlier time doesn't ripple down the list. Each time stays as it was.
- Moving steps up or down doesn't change any times.

### Version 6 — December 18, 2026

**Coordinator phone**
- The phone box now formats itself as **555-555-5555**. Couples type only the digits, and the dashes fill in as they type.
- Anything that isn't a number (extra dashes, dots, spaces, letters) is dropped, and it stops at 10 digits. A leading 1 is removed.
- If they leave the box with fewer than 10 digits, a note asks for all 10 digits, area code first.
- The Word doc shows the number the same way.

### Version 5 — December 18, 2026

**Admin page**
- Added a **Change date** button next to each couple. Tap it, pick the new wedding date, and tap **Save date**. It updates the date the couple uses to open their planner, and the event date inside their planner, at the same time. Their link stays the same, and nothing they've filled in is lost.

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
5. If a wedding date changes, click **Change date** next to the couple and pick the new date. They'll use the new date to open their planner.
6. After the wedding, you can delete the planner from the admin page.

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


## Use your own web address (instead of djrrane001-hash.github.io)

1. Pick an address such as `planner.cleanvibesent.com` (a "subdomain", so your main site is untouched).
2. Where you bought the domain, open DNS settings and add a **CNAME** record: name `planner`, value `djrrane001-hash.github.io`.
3. GitHub → your `wedding_planner` repo → Settings → Pages → **Custom domain** → type the address → Save. When the check passes, tick **Enforce HTTPS**. (GitHub adds a file called CNAME to the repo. Leave it alone.)
4. Firebase console → Authentication → Settings → **Authorized domains** → Add domain → the same address.
5. Open `https://planner.cleanvibesent.com/admin.html` and make new couples from there. Their links will use the new address. Old links keep working.
