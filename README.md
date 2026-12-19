# Gana Suraksha Party — Website

Source for the official website at **https://ganasurakshaparty.org**, hosted free on GitHub Pages.

Pages (each is a plain HTML file):

- `index.html` — Home (hero, quick links, featured video and 3 latest videos)
- `about.html`, `leadership.html`, `videos.html`, `join.html`, `upload.html`, `contact.html`
- `404.html` — shown by GitHub Pages for any address that doesn't exist

Shared by every page:

- `style.css` — all styling (party colours are at the top)
- `site.js` — mobile menu, email links, Copy buttons, upload form, video cards, and redirects for old single-page links (`/#contact` → `contact.html`)

The header menu and footer are repeated in each page; when adding a page or changing a menu item, update every `.html` file.

Other files:

- `logo.png`, `og.jpg` — party emblem and social-share image
- `pulsenode-logo-light.webp`, `pulsenode-logo.webp` — PulseNode Media & Tech logo for the footer credit (dark lettering for light mode, white lettering for dark mode)
- `favicon.ico`, `favicon-32.png`, `icon-192.png`, `apple-touch-icon.png` — browser tab / home-screen icons
- `CNAME` — tells GitHub Pages to serve the site on ganasurakshaparty.org

To update the site, edit the page's `.html` file and commit to `main`; GitHub Pages republishes automatically within a minute or two.

## Videos section

The Videos page shows the 6 latest (the Home page shows 3) uploads from the party's YouTube channel as small cards.
The list lives in `videos.json` and is refreshed every 6 hours by the **Update YouTube videos**
GitHub Action (`.github/workflows/update-videos.yml`, which runs `scripts/update_videos.py`).
To refresh it right away: **Actions → Update YouTube videos → Run workflow**.
If `videos.json` is missing, the Videos page falls back to a single channel player.

A **featured video** is shown above the cards. To change it, edit the video ID in both `index.html` and `videos.html`
(the `featured-video` block: both `data-id` and the iframe `src`). It is left out of the cards below.

## Upload page

`upload.html` lets visitors drag and drop **PDF or JPEG** files (up to 5 files, 10 MB each, 20 MB total)
with their name, phone/email and an optional message. GitHub Pages can't store files, so the page sends them
to a small **Google Apps Script** (`scripts/apps-script/Code.gs`) running on the party's Google account. The script:

- saves each submission in its own sub-folder of **GSP Website Uploads** in Google Drive, with a `details.txt`
- emails a notification with a link to the folder to `ganasurakshaparty@gmail.com`
- accepts only real PDF/JPEG files (it checks the file contents, not just the name), ignores bots
  (hidden "website" field), and allows at most 60 uploads an hour

### One-time setup (about 5 minutes)

1. Sign in to the party's Google account (ganasurakshaparty@gmail.com) and open <https://script.google.com>.
2. **New project**. Name it `GSP website uploads`.
3. Delete what's in `Code.gs`, paste in the whole of `scripts/apps-script/Code.gs` from this repo, and click **Save**.
4. In the function menu at the top choose **setup**, then click **Run**. Google asks for permission:
   **Review permissions → choose the account → Advanced → Go to GSP website uploads (unsafe) → Allow**.
   ("Unsafe" only means Google hasn't reviewed your own script.) This creates the Drive folder.
5. **Deploy → New deployment →** gear icon **→ Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Click **Deploy** and copy the **Web app URL** (it ends in `/exec`).
6. Put that URL in `upload.html`, in `data-endpoint=""` on the `<form id="upload-form">` line, and commit.
   Until then the page tells visitors to email their files instead.

To change the notification email, folder name or limits, edit the settings at the top of `Code.gs`, then
**Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy** (the URL stays the same).
The 5-file / 10 MB / 20 MB limits are also in `site.js`; keep both in step.
