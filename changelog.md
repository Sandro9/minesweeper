## 1.1.0 (2026-12-21)

### Added

- Endless Mode (`/endless`) with a seamless 16×16 chunk-based infinite board, zoom & pan, chunk grid toggle, density options, coordinates, best score tracking, and continue-after-mine support
- Redesigned main menu (`/`) with quick-start presets, Endless Mode banner, best times, statistics, and controls overview
- Four color themes (`Ember`, `Ocean`, `Forest`, `Classic`) with local persistence
- Multi-language support (German & English) via `@jsverse/transloco` with a language switcher
- Expanded Board Generator (`/settings`) with presets, mine count/density modes, live preview, first-click safety options (`3×3 Opening`, `Safe cell only`, `Classic`), chording, and flag limit toggles
- Deterministic seed option (enabled by default) that fixes mines from the seed and auto-opens a safe starting cell before the timer starts
- Chord clicking, keyboard shortcuts (`R` restart, `N` new seed, `F` flag mode), seed copy action, and wrong-flag / exploded-mine indicators
- Version label under the language switcher and in-app changelog overlay

### Changed

- Upgraded Angular from v18 to v22 (`@angular/build`), TypeScript to v6.0, and CI workflow to Node.js 24 and `@angular/cli@22`
- Replaced recursive reveal with iterative flood-fill and wired reactive `OnPush` board updates
- Switched seed hashing to FNV-1a 32-bit and mine placement to Fisher-Yates shuffling for exact, deterministic counts
- Refactored menu, settings, game, and endless UIs into modular themed components with responsive cell sizing
- Updated win/loss overlays, game toolbar/footer, and local persistence for settings, theme, best times, and statistics

### Fixed

- Fixed win condition to trigger when all safe cells are revealed (auto-flagging remaining mines) instead of requiring manual flagging of every mine
- Fixed flagging beyond the mine limit throwing an error, and blocked revealing flagged cells or interacting after win/loss
- Fixed first-click safety handling (preserving pre-placed flags on deferred placement and falling back to the safest cell when no zero cell exists)
- Fixed timer starting before the first player move, off-by-one elapsed seconds, and missing timer reset/cleanup
- Fixed `appTime` formatting for missing/invalid values, negative durations, and zero-padded minutes with hours
- Fixed seed hash collisions for anagrams (e.g. `"ab"` vs. `"ba"`)
- Fixed board rendering updates under `OnPush` and revealed all mines (plus wrong flags and the exploded mine) on loss

## 1.0.1

### Fixed

- Fixed invalid board generation when width and height are different
