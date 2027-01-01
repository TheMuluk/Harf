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

## Publish with GitHub Pages

This repository includes an automated GitHub Pages workflow at `.github/workflows/deploy-pages.yml`.

1. Create a new repository on GitHub named `harf`. Do not initialize it with an extra README, license, or `.gitignore`, because those files are already included.
2. Upload the **contents** of the extracted `harf` folder to the repository root. Keep the directory structure and hidden files such as `.github` and `.gitignore`.
3. Commit the upload to the `main` branch.
4. In the repository, open **Settings → Pages**.
5. Under **Build and deployment → Source**, select **GitHub Actions**.
6. Open the **Actions** tab. The workflow named **Deploy Harf to GitHub Pages** will run automatically after the push. Wait until it succeeds.
7. GitHub will show the published website URL in the workflow run or under **Settings → Pages**.

Every subsequent push to `main` runs the tests, rebuilds the PWA, and deploys the updated site. The published PWA can be installed from a supported browser. Open it once while online so its service worker can cache the app; after that, the cached app works offline.

### Uploading folders through the GitHub website

GitHub's browser uploader accepts files and folders dragged into the upload area in supported browsers, but it can be awkward for hidden folders. For a reliable first upload, use **GitHub Desktop**:

1. Install [GitHub Desktop](https://desktop.github.com/) and sign in.
2. Create the empty `harf` repository on GitHub, then choose **File → Clone repository** in GitHub Desktop.
3. Copy the extracted project files and folders into the cloned `harf` folder. Copy the contents of the extracted `harf` directory, not the outer ZIP folder.
4. Return to GitHub Desktop. Enter `Initial commit: publish Harf learning platform` as the summary and select **Commit to main**.
5. Select **Publish repository** or **Push origin** to upload the files to GitHub.

GitHub Desktop preserves nested folders and hidden files without requiring you to create each folder manually.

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
