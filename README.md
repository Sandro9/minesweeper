# Minesweeper

A modern, web-based **Minesweeper** built with **Angular 22**, **TypeScript 6**, and **Tailwind CSS**. It includes a classic game mode with deterministic seeds, a customizable board generator, an infinite chunk-based Endless Mode, color themes, and German/English localization. The goal is to reveal all safe cells without hitting a mine — remaining mines are automatically flagged when you win.

<img width="557" height="740" alt="image" src="https://github.com/user-attachments/assets/977662fb-fa9b-42f4-ac97-ed4b019dbba8" />

## Features

### Main Menu (`/`)

- Quick-start difficulty presets: **Easy** (`9×9`, 10 mines), **Medium** (`16×16`, 40 mines), and **Hard** (`30×16`, 99 mines)
- Direct entry to Endless Mode
- Local best times, statistics, and controls overview

### Classic Mode (`/game`)

- Deterministic seeded generation (FNV-1a 32-bit hashing + Fisher-Yates shuffle) with a one-click seed copy action
- Iterative flood-fill reveal and chord clicking
- Keyboard shortcuts: `R` restart, `N` new seed, `F` toggle flag mode
- Automatic win detection when all safe cells are revealed (auto-flagging remaining mines)
- Timer (starts on the first player move), remaining mine counter, and wrong-flag / exploded-mine indicators on loss

### Endless Mode (`/endless`)

- Seamless `16×16` chunk-based infinite board
- Zoom & pan, optional chunk grid overlay, coordinates, and configurable mine density
- Best score tracking and continue-after-mine support

### Board Generator & Settings (`/settings`)

- Presets plus custom grid sizes (`5–30` width × `5–24` height)
- Mine count or density mode with live board preview
- First-click safety options (`3×3 Opening`, `Safe cell only`, `Classic`)
- Deterministic seed mode (enabled by default, auto-opens a safe starting cell before the timer starts)
- Toggles for chording and flag limiting

### Themes, i18n & Changelog

- Four color themes (`Ember`, `Ocean`, `Forest`, `Classic`) persisted in `localStorage`
- German and English localization via `@jsverse/transloco` with an in-app language switcher
- Version label and in-app changelog overlay (reads from `changelog.md`)

## Future Plans

- Online leaderboards and shared high scores
- Additional visual skins and board styles

## Requirements

- **Node.js** `^22.22.3`, `^24.15.0`, or `>=26.0.0` (required by Angular CLI 22)
- **npm**

## Installation

1. **Clone the repository**:

   ```bash
   git clone https://github.com/Sandro9/minesweeper.git
   ```

2. **Install dependencies**:

   ```bash
   cd minesweeper
   npm install
   ```

3. **Start the development server**:

   ```bash
   npm start
   ```

   The app will be available at `http://localhost:4200/`.

## Scripts

| Command                | Description                                          |
| ---------------------- | ---------------------------------------------------- |
| `npm start`            | Start the Angular dev server (`ng serve`)            |
| `npm run build`        | Build for production into `dist/minesweeper`         |
| `npm run watch`        | Rebuild continuously in development configuration    |
| `npm run format`       | Format the codebase with Prettier                    |
| `npm run format:check` | Check formatting with Prettier (also enforced in CI) |

## Deployment

The GitHub Actions workflow in [.github/workflows/main.yml](.github/workflows/main.yml) runs on pushed tags (or manual dispatch), installs dependencies with `npm ci`, checks formatting via `npm run format:check`, builds the app with `npm run build -- --base-href "/minesweeper/"`, copies `index.html` to `404.html`, and deploys to the `gh-pages` branch.

## Contributing

Contributions are welcome! Fork the repository, create a pull request, or report an issue.

1. Fork it
2. Create your feature branch (`git checkout -b feature/fooBar`)
3. Commit your changes (`git commit -am 'Add some fooBar'`)
4. Push to the branch (`git push origin feature/fooBar`)
5. Create a new Pull Request
