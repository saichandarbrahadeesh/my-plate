# My plate

A simple daily meal picker. Each finished meal is saved in a Google Sheet, and one Google Calendar entry a day shows the score, from 0/4 to 4/4.

## Part 1: Google Sheet (about 10 minutes, on a computer)

1. Open https://sheets.new and name the sheet `My plate`.
2. Open **Extensions > Apps Script**. Delete the code you see. Paste all of `google-script/Code.gs`. Save.
3. Go back to the sheet and reload it. A **My plate** menu appears after a few seconds.
4. Choose **My plate > 1. Set up**. Google asks for permission. It may say the app is not verified, because it is your own script. Choose **Advanced**, then **Go to (project name)**, then **Allow**. If nothing happens after that, choose **1. Set up** again.
5. A box shows `#k=` and a long key. Copy it. Keep it private and never put it in GitHub.
6. In Apps Script, choose **Deploy > New deployment**. Type: **Web app**. Execute as: **Me**. Who has access: **Anyone**. Choose **Deploy** and copy the web app URL. It ends with `/exec`.

"Anyone" is needed because the page has no login. The script refuses every request that does not have the key.

## Part 2: GitHub Pages (about 5 minutes)

1. Open `config.js` and paste the web app URL between the quotes of `SCRIPT_URL`.
2. Create a public repository named `my-plate`. Upload all the files, not the zip.
3. Open **Settings > Pages**. Source: **Deploy from a branch**. Branch: `main`, folder `/ (root)`. Save.
4. After a minute or two, the page is at `https://YOUR-NAME.github.io/my-plate/`.

## Part 3: The link

1. Add the key to the end: `https://YOUR-NAME.github.io/my-plate/#k=YOUR-KEY`
2. Open it on your phone. It must say **Saved ✓** under the plate.
3. Finish one test meal. Check the sheet and the new `My plate` calendar. Then tap **Change this meal** to undo it.
4. Send the full link. Open it in Chrome or Safari, then choose **Add to Home Screen**.
5. In Google Calendar on a computer, open the settings of the `My plate` calendar and share it with the other person.

New phone: open the same full link. All meals come back.

## Later changes

- **Goals:** change the numbers in `config.js`.
- **Time zone:** change `TZ` in the script. It is set to India.
- **After any script change:** choose **Deploy > Manage deployments > Edit > Version: New version > Deploy**. The URL stays the same.
- **Link seen by a stranger:** choose **My plate > Make a new key**, then send the new link.
- **Backup:** the sheet is the main copy. Do not delete or rename the `Meals` and `Days` tabs or their columns.
