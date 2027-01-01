# Architecture and data storage

Harf is a static browser application. It has no backend service, user accounts, or transmission of learning progress.

## Source modules

- `src/content.js`: alphabet, letter shapes, letter lessons, and levels 1–2.
- `src/content2.js`: harakat, introductory vocabulary, and levels 3–4.
- `src/exercise-logic.js`: DOM-independent answer-option logic.
- `src/app.js`: navigation, rendering, exercise flow, and local state.
- `src/cards.js`: flashcards, review scheduling, and import/export.
- `src/stats.js`: statistics and daily review.
- `src/styles.css`: application styling.
- `build.py`: generates the standalone HTML file and PWA package.

## Local data

The existing storage layout is preserved. `harf-progress` stores lesson and letter progress; `harf-extra` stores flashcards and additional statistics. Import and export use local browser files. No user accounts or server profiles are created.

## Offline behavior

`dist/pwa/` contains the complete application, including the embedded font and service worker. After the first successful load over HTTPS, the app shell, manifest, and icons are cached locally. Navigation, exercises, and local data storage then work without a network connection. Browsers do not allow service workers on ordinary `file://` URLs; the installable PWA requires HTTPS or localhost.

## Arabic letter forms

Arabic letter forms are selected according to actual joining behavior. Letters that join on both sides have isolated, initial, medial, and final forms. Right-joining letters do not have distinct initial or medial forms; hamza does not join. Exercises must not present non-existent forms as separate learning items.

## Form selection and answer options

Form selection follows Arabic joining rules. Right-joining letters (for example, alif, dal, dhal, ra, zay, and waw) do not have separate initial or medial forms. These forms are therefore excluded from lookup and exercise data. The four answer choices are drawn exclusively from the names in `LETTERS`; distractors are other entries from the same collection.
