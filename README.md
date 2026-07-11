# SAI TECH SOLUTIONS — Local Web App

This repository contains a small Python-backed single-page application served from `server.py` and static frontend files (`index.html`, `app.js`, `style.css`).

Quick start (run locally):

```bash
python server.py
# then open http://127.0.0.1:3000 in your browser
```

Docker (build and run):

```bash
docker build -t saitech-app .
docker run -p 3000:3000 saitech-app
```

Quick-share with ngrok (expose local server):

1. Install ngrok from https://ngrok.com
2. Run:

```bash
ngrok http 3000
```

3. Copy the public URL shown by ngrok and share it with friends.

Deploy to Render / Railway / Fly.io (simple):

- Push this repo to GitHub.
- On Render or Railway, create a new web service and point it to this repository. Set the start command to `python server.py` or use the included `Procfile`.

Notes:
- The app uses a local SQLite DB (`users.db`). For production, migrate to a managed DB and update `server.py` connection string accordingly.
- `requirements.txt` is currently empty because this app uses Python stdlib. Add dependencies there if you extend the app.
