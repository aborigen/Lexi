
# Changelog

## [2.42.0] - 2024-08-13
### Added
- **Russian Content Expansion**: Added 12 new 5-letter levels with unique hints, bringing the total Russian collection to 50 levels.

## [2.41.0] - 2024-08-12
### Added
- **Russian Content Expansion**: Added 13 new levels featuring evocative 5-letter words and literary hints, bringing the total Russian collection to 38 levels.

## [2.40.0] - 2024-08-11
### Added
- **Russian Locale Expansion**: Added 15 new levels specifically using 5-letter words with literary and descriptive hints, bringing the total to 25 Russian levels.

## [2.39.0] - 2024-08-10
### Added
- **Poetry Levels**: Integrated 10 new levels featuring classic poetry (Frost, Dickinson, Pushkin) in a dedicated `poetry.json` file.
- **Build Automation**: Added `zip` and `export` scripts to `package.json` for streamlined static web publishing.
- **Documentation**: Created `docs/ARCHITECTURE_LAYOUT.md` to formalize the Platform Adapter Pattern.

### Changed
- **Font Strategy**: Removed `next/font` dependency in favor of a high-quality system font stack to resolve subset errors and optimize static export.
- **Interaction**: Rotated the letter circle 45 degrees clockwise for a more dynamic visual layout.

## [2.38.0] - 2024-08-08
### Added
- **Content Expansion**: Added 10+ new levels across English and Russian locales.
- **Enhanced Hints**: Populated all new levels with contextually rich literary citations.

## [2.37.2] - 2024-08-07
### Changed
- **Visual Feedback**: Refactored `ScoreParticles` to implement a "Falling Coins" physics effect with 3D rotation and magnetic collection.
- **Session Logic**: Isolated level shuffling from session persistence to ensure consistent level numbering while maintaining a fresh start every time.

## [2.37.1] - 2024-08-06
### Added
- **Progress Persistence**: Solved levels are now tracked in `localStorage` and filtered out of the active pool.
- **Reset Logic**: Added a "Reset Game" option in settings to clear high scores and solved level history.

## [2.37.0] - 2024-08-05
### Added
- **Platform Adapter Refactor**: Implemented a formal Strategy pattern in `src/lib/platforms-sdk.ts` for Yandex, VK, and Sber integration.
- **Sber Salute Scaffold**: Added full support for Sber Devices assistant client, including state synchronization and event handling.
- **Level Shuffling**: Implemented automatic level randomization on game start.
