# Clean Vibes wedding planner: setup

This is a reusable online planning packet. You make one planner for each couple from your admin page and text or email them their link. They open it on any phone or computer with their wedding date. No account or app is needed. Everything they type saves live, and you see it too.

It runs for free on GitHub Pages, which hosts the website, and Firebase, which saves the answers. The setup takes about 20 minutes, and you only do it once.

## 1. Firebase (saves the answers)

1. Go to console.firebase.google.com and sign in with a Google account. Click **Create a project** and name it something like `cleanvibes-planner`. You can turn off Google Analytics.
2. On the project home page, click the **Web** icon (`</>`) to add a web app. Name it anything and register it. Firebase then shows a block called `firebaseConfig`. Copy each value into the matching line of **firebase-config.js** in this folder.
3. In the left menu, open **Build → Firestore Database → Create database**. Choose **Production mode** and pick a location near you (for example `us-east1`).
4. Still in Firestore, open the **Rules** tab. Delete what's there and paste in everything from **firestore.rules**. Replace `YOUR_EMAIL_HERE` with the email you'll sign in with, then click **Publish**.
5. Open **Build → Authentication → Get started**. Turn on **Email/Password**. Then go to the **Users** tab, click **Add user**, and enter the email from step 4 plus a password. This is your admin login.

## 2. Your logo

Your logo is already in this folder as **logo.png**, taken from your Google Doc. To use a different one, replace that file and keep the same name.

## 3. GitHub Pages (hosts the website)

1. Sign in at github.com, or create a free account. Click **New repository**, name it `planner`, set it to **Public**, and create it.
2. Click **uploading an existing file** and drag in every file from this folder. Click **Commit changes**.
3. Go to **Settings → Pages**. Under "Build and deployment", choose **Deploy from a branch**, then **main** and **/(root)**, and click **Save**. After a minute or two your site is live at `https://YOUR-GITHUB-NAME.github.io/planner/`.
4. Back in Firebase, go to **Authentication → Settings → Authorized domains → Add domain** and add `YOUR-GITHUB-NAME.github.io`.

## Using it for each new client

1. Open `https://YOUR-GITHUB-NAME.github.io/planner/admin.html` and sign in.
2. Under **New couple**, enter their names and wedding date, then click **Create planner**.
3. Copy the link it gives you and text or email it to the couple. They open it with their wedding date.
4. To print or edit a couple's packet, click **Word doc** next to their name on the admin page (or **Download Word doc** inside their planner). It opens in Microsoft Word, or in Google Docs if you upload it to Google Drive and choose **Open with → Google Docs**.
5. Your admin page lists every couple, how much of their packet is filled in, and an **Open** button. From inside a planner, **Print day-of sheet** gives you the printable version for the wedding day.
6. After the wedding, you can delete the planner from the admin page.

## How private it is

Each link contains a random 14-character code that can't be guessed. Only someone with the link can open that couple's planner. The wedding date is a second check on top of that. Only you, signed in, can see the list of all couples, create new planners or delete them.
