# Harf — Arabic Learning Platform

Harf is a German-language, locally stored platform for learning the Arabic alphabet, connected letter forms, harakat, and introductory vocabulary. This repository extends the existing application and preserves its minimalist interface, four learning levels, flashcards, statistics, and import/export features.

## Features

- Four learning levels covering letter forms, connected forms, harakat, and introductory vocabulary.
- Free practice with immediate feedback and four multiple-choice answers.
- Arabic letter forms are displayed; answer choices use German letter names.
- Flashcards, review tools, statistics, and daily practice.
- Local progress storage and local import/export.
- Installable Progressive Web App (PWA) with an embedded Arabic font and offline caching.
- No account, registration, backend, or proprietary AI provider dependency.

## Quick start

Requirements: Node.js 18+ and Python 3.10+.

```sh
npm install
npm test
npm run build
```

Build outputs:

- `dist/Harf.html` — standalone HTML file with the application, font, and learning content.
- `dist/pwa/` — installable PWA output for static hosting.

A service worker requires HTTPS or `localhost`; it cannot run from a regular `file://` URL.


## Repository structure

```text
harf/
├── .github/                 # GitHub Actions and issue templates
├── docs/                    # Architecture and data-storage documentation
├── src/                     # Application source files
│   ├── app.js               # UI, navigation, exercises, and local state
│   ├── cards.js             # Flashcards, review, and import/export
│   ├── content.js           # Alphabet, letter forms, and levels 1–2
│   ├── content2.js          # Harakat, vocabulary, and levels 3–4
│   ├── exercise-logic.js    # DOM-independent exercise logic
│   ├── stats.js             # Statistics and daily review
│   └── styles.css           # Application styles
├── tests/                   # Automated tests
├── build.py                 # Standalone HTML and PWA build script
├── CONTRIBUTING.md          # Contribution guidelines
├── LICENSE                  # MIT license for application code
└── OFL.txt                  # Separate font license
```

## Privacy and offline storage

Harf has no user accounts, registration, backend, or server-side user profiles. Learning progress and personal data remain in the browser's local storage. Import and export use local browser files. The application does not require an AI SDK or proprietary provider service.

## Contributing and reporting issues

Bug reports and feature requests are welcome. Use the issue templates in `.github/ISSUE_TEMPLATE/`. Read [CONTRIBUTING.md](CONTRIBUTING.md) before submitting changes. GitHub Actions runs the automated test suite and build on pushes and pull requests.

## Licensing

The application code is licensed under the MIT License; see [LICENSE](LICENSE). The embedded Noto Naskh Arabic font is licensed separately under the SIL Open Font License 1.1; see [OFL.txt](OFL.txt).

## Compatibility notes

Do not rename existing lesson IDs: saved progress refers to these identifiers. Preserve the `harf-progress` and `harf-extra` storage keys and existing import/export formats unless an explicit migration is added.
