# JAIMIN_KADIWAL.core — portfolio site

A VLSI-themed interactive portfolio styled as a 5-stage processor pipeline
(IF → ID → EX → MEM → WB), with a "power-on" boot sequence, blueprint
schematic aesthetic, and live HUD telemetry.

## Files

- `index.html` — structure + content (edit here to update portfolio info)
- `style.css`  — visual design (colors, layout, typography)
- `script.js`  — boot sequence, scroll tracking, telemetry

## Deploying to GitHub Pages (step by step)

No coding knowledge required. Everything can be done in a web browser.

### 1. Create a GitHub account
Go to https://github.com/signup if you don't have one.

### 2. Create a new repository
- Click the **+** icon (top-right) → **New repository**
- Name it: `jaiminkadiwal.github.io` (replace `jaiminkadiwal` with your
  actual GitHub username — the name **must** match `username.github.io`)
- Set it to **Public**
- Check **Add a README file**
- Click **Create repository**

### 3. Upload the site files
- On the repo page, click **Add file → Upload files**
- Drag these three files in: `index.html`, `style.css`, `script.js`
- Scroll down, click **Commit changes**

### 4. Enable GitHub Pages
- Go to **Settings** (top of repo) → **Pages** (left sidebar)
- Under **Source**, select **Deploy from a branch**
- Branch: **main**, Folder: **/ (root)** → **Save**
- Wait ~1 minute. Your site is live at:
  `https://YOUR_USERNAME.github.io`

## Updating content

Open `index.html` in any text editor (VS Code, Notepad, TextEdit).
Look for `<!-- STAGE N -->` comments — each section is clearly labeled.
Any text between `>` and `<` tags is safe to edit.

**Marked with `[EDIT: ...]`** — these are placeholders I left for you to
fill in (specifically the Johns Hopkins degree/dates, in case mine don't
match yours).

To re-upload an edited file:
- Open the file in the GitHub web UI → click the pencil (edit) icon →
  paste new content → **Commit changes**
- Your site updates automatically in ~30 seconds.

## Tips

- **Hold R for 1 second** to replay the boot sequence (easter egg).
- The boot sequence only shows on a visitor's **first visit** — after that,
  returning visitors skip straight to the site.
- The site is fully responsive (works on phones).
- To reset the boot for a visitor: they can clear site data in their
  browser, or open the site in an incognito window.

## License

Yours. Do what you like with it.
