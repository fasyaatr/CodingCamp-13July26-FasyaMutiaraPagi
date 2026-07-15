# Project Directory Structure

## Repository Layout
```
/
├── .git/                  # Git repository metadata
├── .kiro/                 # Kiro config folder
│   └── steering/          # AI Steering guidelines
│       ├── product.md
│       ├── tech.md
│       └── structure.md
├── css/                   # Stylesheet folder
│   └── style.css          # Exactly one CSS stylesheet
├── js/                    # Application scripts folder
│   └── app.js             # Exactly one Application JS entrypoint
└── index.html             # Dashboard homepage HTML
```

## Folder Rules
- **Styles**: Must contain only `css/style.css` for app styles. No inline styles in HTML except dynamic UI rendering needs.
- **Scripts**: Must contain only `js/app.js` for app behaviors.
- **HTML**: Main entry points reside in root `index.html`.
