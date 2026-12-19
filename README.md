# Gana Suraksha Party — Website

Source for the official website at **https://ganasurakshaparty.org**, hosted free on GitHub Pages.

Pages (each is a plain HTML file):

- `index.html` — Home (hero, quick links, featured video and 3 latest videos)
- `about.html`, `leadership.html`, `videos.html`, `join.html`, `documents.html`, `contact.html`
- `upload.html` — old address; redirects to `documents.html`
- `404.html` — shown by GitHub Pages for any address that doesn't exist

Shared by every page:

- `style.css` — all styling (party colours are at the top)
- `site.js` — mobile menu, email links, Copy buttons, Documents folder, video cards, and redirects for old single-page links (`/#contact` → `contact.html`)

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

## Documents page

`documents.html` shows the files in one shared **Google Drive folder** (PDFs, JPEGs, any file Drive can preview).
The party team adds or removes documents just by uploading to / deleting from that folder, from a computer or
the Google Drive phone app; the website updates by itself, no coding needed.

**Everything in that folder is public**, so only put documents there that are meant for the website.

### One-time setup

1. In the party's Google Drive (ganasurakshaparty@gmail.com) create a folder, e.g. **GSP Website Documents**.
2. Right-click it → **Share** → under *General access* choose **Anyone with the link** → role **Viewer** → **Done**.
3. To let other team members upload: in the same Share box, add their Gmail addresses as **Editor**.
4. Copy the folder link. It looks like `https://drive.google.com/drive/folders/1AbC...xyz`; the part after
   `/folders/` is the folder ID.
5. Put the ID in `documents.html`, in `data-folder=""` on the `<div class="docs" id="docs">` line, and commit.
   Until then the page shows "Documents will appear here soon".
