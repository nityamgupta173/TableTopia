# TableTopia — Tablet Tabletop & Puzzle Suite

A zero-build, touch-first web platform featuring **4 Pass-and-Play Multiplayer Games** and **5 Single-Player Logic Games**, designed for tablets and ready for instant deployment on **Vercel**.

## Included Games

### Multiplayer Suite (2–4 Players, Pass-and-Play)
1. **Ludo** — Full 15×15 board, 8 safe zones, captures, bonus rolls, customizable house rules.
2. **Full-Scale Monopoly** — All 40 tiles, color sets, houses/hotels, mortgaging, auctions, player-to-player trading, Jail, and Chance/Community Chest decks.
3. **Carrom** — 60fps 2D pocket physics on HTML5 Canvas, baseline striker slider, drag-to-flick aiming, Queen + Cover rules, and 1v1 or 2v2 Teams.
4. **Chain Reaction** — Neon bioluminescent grid, critical-mass orb cascades, undo support, and automatic elimination.

### Single-Player Suite (Touch-First Logic & Puzzles)
5. **Sudoku** — Procedural Easy/Medium/Hard puzzles, pencil notes, smart highlighting, mistake counter, and timer.
6. **2048** — Smooth swipe & keyboard controls, 4×4 and 5×5 boards, undo history, and saved high scores.
7. **Queens** — Procedural 6×6, 7×7, and 8×8 puzzles with colored regions, drag-to-mark X, and live rule validation.
8. **Tango** — Procedural 6×6 Sun & Moon logic grids with `=` and `×` adjacency constraints.
9. **Zip** — Procedural continuous-path puzzles (5×5, 6×6, 7×7) with touch-drag path drawing and ordered checkpoints.

## Folder Structure
```text
tabletopia/
├── index.html
├── style.css
├── vercel.json
├── README.md
└── js/
    ├── hub.js
    ├── ludo.js
    ├── monopoly.js
    ├── carrom.js
    ├── chain-reaction.js
    ├── sudoku.js
    ├── game2048.js
    ├── queens.js
    ├── tango.js
    └── zip.js
```

## Deploy to GitHub & Vercel
```bash
cd tabletopia
git init
git add .
git commit -m "Initial commit: TableTopia 9-game tablet suite"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/tabletopia.git
git push -u origin main
```
Then import the repository in **Vercel** — leave Build Command empty and Output Directory as `.` (default).
