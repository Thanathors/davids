# David's: setup

Two GitHub repos:

| Repo | Visibility | Holds |
|---|---|---|
| `davids-data` | **private** | `tickets.json`, `todo.json` (To Do tab), `notes.json` (Notes tab), `devlog.json`, `apps/` (Apps tab pages), `tickets.py`, `todo.py`, `vault.py` (your data, from `C:\Users\dlarouche\tickets`) |
| `davids` | public | `index.html`, `js/` (the app's code, one file per section), `manifest.webmanifest`, `sw.js` (offline), icons (the app shell, no data) |

The app repo is public only because GitHub Pages is free for public repos. It holds no tickets, to-dos, notes, devlog or apps: everything shown comes from the private repo through each device's own token.

## 1. GitHub (once)

1. Sign in at github.com, or create an account.
2. Create a **private** repo named `davids-data`, empty (no README).
3. Create a **public** repo named `davids`, empty.
4. Create a token: Settings → Developer settings → Personal access tokens → **Fine-grained tokens** → Generate new token.
   - Repository access: **Only select repositories** → `davids-data`.
   - Permissions → Repository → **Contents: Read and write**.
   - Pick an expiry (up to a year; you'll paste a new one in the app when it runs out).
   - Copy the token (`github_pat_…`).

## 2. Push the data (this PC)

Claude can run these for you once you give it your GitHub username:

```bash
cd ~/tickets
git init -b main
git config user.name "YOUR NAME"
git config user.email "YOUR_GITHUB_EMAIL"
git add -A && git commit -m "Initial tickets"
git remote add origin https://github.com/YOUR_USERNAME/davids-data.git
git push -u origin main
```

Git asks you to sign in to GitHub in the browser the first time.

## 3. Publish the app

Upload the app files (`index.html`, the `js/` folder, `manifest.webmanifest`, `sw.js` and the icons) to `davids`, either through **Add file → Upload files** on GitHub or with git. Then go to Settings → Pages → Source: **Deploy from a branch**, `main`, `/ (root)` → Save.

After a minute it's at `https://YOUR_USERNAME.github.io/davids/`.

## 4. Each device

**Browser (any PC):** open the app URL, then ⚙ → enter your username, `davids-data`, and the token → **Save & connect**.

**Phone:** open the URL, connect the same way, then add it to your home screen. On iPhone: Safari → Share → **Add to Home Screen**. On Android: Chrome → ⋮ → **Add to Home screen**.

**Claude on the personal PC:**

Run `setup-pc.sh` in Git Bash (see the top of that file). It gets `~/tickets` and `~/claude-shared`, and links the `/ticket` and `/todo` skills.

## 5. Encryption

The data files can be encrypted with one data key, so the repo alone shows nothing (its older history stays readable). Each device keeps the key next to its token.

1. On a PC with the clone: `python vault.py newkey` makes `davids.key` in the folder that holds the clone. Copy the key to a password manager: **if every copy is lost, the data is lost**.
2. `python vault.py encrypt` encrypts everything and pushes. `python vault.py decrypt` undoes it.
3. First device: ⚙ → **Data key** → **Save & connect**. Then **Copy connection code** gives one code (repository, token, key) to paste in ⚙ on the others. Treat it like a password.
4. Other PCs: put the same `davids.key` in the folder that holds the clone, and `python -m pip install cryptography`.

To edit a mini app: `python vault.py get apps/snake.html <somewhere>/snake.html`, edit it, then `python vault.py put <somewhere>/snake.html apps/snake.html`.

## Notes

- Using a personal GitHub account from a work PC may be covered by your company's IT policy; check if unsure.
- The app saves instantly, shows **Synced** / **Saving…** in the corner, and refreshes when you come back to it or every 30 s. If two devices change things at the same time, both changes are kept.
- The token stays in that browser's storage. **Sign out** in ⚙ removes it from the device. If a phone is lost, delete the token on GitHub.
- To test the app without GitHub: `python mock_github.py ~/tickets/tickets.json`, open http://localhost:8766, and in ⚙ → Advanced set the API URL to `http://localhost:8766`.
