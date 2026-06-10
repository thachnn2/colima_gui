# Colima GUI

A lightweight desktop GUI for [Colima](https://github.com/abiosoft/colima) — manage your local Docker containers and images without touching the terminal.

Built with [Tauri v2](https://tauri.app) + React + Tailwind CSS.

---

## Features

- **Dashboard** — start, stop, and restart Colima with configurable CPU / memory / disk; live log output streamed in real time
- **Containers** — list all containers (running + stopped), start / stop / remove, view logs
- **Images** — list local Docker images, pull new images, remove unused ones
- **Settings** — persist default resource allocations across sessions

---

## Requirements

### macOS only

This app targets macOS (Apple Silicon & Intel). It reads binaries directly from `/opt/homebrew/bin`, so Homebrew is required.

| Dependency | Install | Notes |
|---|---|---|
| [Homebrew](https://brew.sh) | `/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"` | Package manager |
| [Colima](https://github.com/abiosoft/colima) | `brew install colima` | Container runtime |
| [Docker CLI](https://docs.docker.com/engine/install/) | `brew install docker` | CLI only — no Docker Desktop needed |
| [Node.js](https://nodejs.org) ≥ 18 | `brew install node` | Frontend build |
| [Rust](https://rustup.rs) stable | `curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs \| sh` | Tauri backend |
| Xcode Command Line Tools | `xcode-select --install` | Required by Rust/Tauri |

Verify everything is in place:

```bash
colima --version
docker --version
node --version
rustc --version
cargo --version
```

---

## Getting Started

### 1. Clone the repo

```bash
git clone https://github.com/thachnn2/colima_gui.git
cd colima_gui
```

### 2. Install JS dependencies

```bash
npm install
```

### 3. Run in development mode

```bash
npm run tauri dev
```

This starts the Vite dev server and opens the Tauri window. Hot-reload is active for the frontend.

### 4. Build a production app bundle

```bash
npm run tauri build
```

The output `.app` bundle is placed in `src-tauri/target/release/bundle/macos/`.

---

## Project Structure

```
colima-gui/
├── src/                    # React frontend
│   ├── App.tsx             # Root layout + tab navigation
│   ├── components/
│   │   ├── Dashboard.tsx   # Colima start/stop/restart + resource config
│   │   ├── Containers.tsx  # Docker container management
│   │   ├── Images.tsx      # Docker image management
│   │   └── Settings.tsx    # Persistent defaults
│   └── index.css           # Tailwind entry
├── src-tauri/              # Rust backend (Tauri)
│   ├── src/
│   │   ├── commands/
│   │   │   ├── colima.rs   # colima_status / start / stop / restart
│   │   │   └── docker.rs   # docker containers + images commands
│   │   └── lib.rs          # Tauri app setup + command registration
│   └── tauri.conf.json     # App metadata, window config, bundle targets
├── package.json
└── vite.config.ts
```

---

## How It Works

The Rust backend shells out to `/opt/homebrew/bin/colima` and `/opt/homebrew/bin/docker` directly. Docker is pointed at Colima's socket (`~/.colima/default/docker.sock`) so Docker Desktop is never required.

When `colima start` / `stop` / `restart` runs, stdout and stderr are streamed line-by-line to the frontend via a Tauri event (`colima-output`), giving live log output in the Dashboard.

---

## Troubleshooting

**`colima not found` error in the app**
Colima must be installed at `/opt/homebrew/bin/colima`. If you used a different install path, update `COLIMA` in `src-tauri/src/commands/colima.rs`.

**Containers tab shows an error**
Colima must be running first. Start it from the Dashboard tab.

**Build fails with Rust errors**
Make sure your Rust toolchain is up to date:
```bash
rustup update stable
```

---

## License

MIT
