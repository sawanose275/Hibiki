<div align="center">

# Hibiki (響)

A client-side Spotify playlist organizer.

<p>
  <a href="https://sawanose275.github.io/Hibiki/">Live Site</a> ·
  <a href="#features">Features</a> ·
  <a href="#setup">Setup</a> ·
  <a href="#running-locally">Running Locally</a> ·
  <a href="#project-structure">Structure</a> ·
  <a href="#license">License</a>
</p>

<img src="assets/wallpapers/vista-aurora.jpg" alt="Hibiki" width="520" />

</div>

---

**Hibiki (響)** — meaning *resonance / echo* — lets you shuffle and sort Spotify playlists of any size directly in your browser. It runs 100% client-side with Spotify OAuth 2.0 (PKCE), keeping your Client ID and tokens strictly in your browser.

Spotify only allows reordering playlists you own or collaborative playlists. Local files (`spotify:local:`) are skipped automatically.

---

## Features

### Shuffle Modes

| Mode | Description |
| :--- | :--- |
| **Full Shuffle** | Randomizes every track in the playlist |
| **By Album** | Randomizes album order while keeping tracks from the same album together |
| **By Artist** | Randomizes artist order while keeping tracks from the same artist together |
| **By Name** | Groups tracks by starting letter and shuffles both groups and tracks inside them |

### Sorting Modes

| Criterion | Options |
| :--- | :--- |
| **Track Name** | A → Z / Z → A |
| **Artist** | A → Z / Z → A |
| **Album** | A → Z / Z → A |
| **Release Date** | Newest / Oldest |
| **Duration** | Longest / Shortest |
| **Popularity** | Most Popular / Least Popular |
| **Date Added** | Newest / Oldest |

- 80 selectable wallpapers.
- Optional sound notifications with a mute toggle.
- Handles playlists up to 10,000 tracks with virtual scrolling, inline search, column sorting, preview, and undo.
- Supports 10 languages with automatic browser detection (`EN`, `PT`, `ES`, `FR`, `DE`, `IT`, `JA`, `KO`, `ZH`, `RU`).
- Responsive layout for desktop and mobile.

---

## Setup

Because Spotify apps in development mode only allow a small set of accounts, each user creates their own free Spotify app and pastes the Client ID in Hibiki.

### 1. Create a Spotify App

1. Open the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard) and click **Create App**.
2. Enter any app name and description.
3. Under **Redirect URIs**, add the exact URL (including the trailing `/`):
   - **Live site:** `https://sawanose275.github.io/Hibiki/`
   - **Local testing:** `http://127.0.0.1:5500/`
4. Under **APIs used**, check **Web API**.
5. Save and copy your **Client ID**.

### 2. Connect and Organize

1. Open Hibiki.
2. Click **Configure Client ID**, paste your Client ID, and save.
3. Click **Log in with Spotify** and authorize access.
4. Pick a playlist, choose a shuffle or sort mode, and click **Save to Spotify**.

---

## Running Locally

```bash
python3 -m http.server 5500 --bind 127.0.0.1
```

Then open `http://127.0.0.1:5500/` in your browser (use the exact host registered in your Spotify app; `127.0.0.1` and `localhost` are treated differently by Spotify).

---

## Project Structure

```text
├── index.html
├── src/
│   ├── css/
│   │   └── style.css
│   └── js/
│       ├── i18n.js
│       ├── theme-sound.js
│       ├── spotify-auth.js
│       ├── spotify-api.js
│       ├── sorters.js
│       ├── app.js
│       └── desktop.js
├── assets/
│   ├── icons/
│   │   └── aero/
│   ├── wallpapers/
│   └── sounds/
├── robots.txt
├── sitemap.xml
├── LICENSE
└── README.md
```

---

## License

Released under the [MIT License](LICENSE).
