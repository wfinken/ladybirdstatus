# Ladybird Status

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![WPT Data](https://img.shields.io/badge/Data-wpt.fyi-0A7EFA)](https://wpt.fyi/)

Ladybird Status is a browser-compatibility dashboard that tracks Ladybird's Web Platform Tests (WPT) progress against Chrome, Edge, Firefox, and Safari using live public run data.

**Quick links:** [Features](#features) • [Views](#views) • [Data Methodology](#data-methodology) • [Getting Started](#getting-started) • [Repository](#repository)

## Table of Contents

- [Features](#features)
- [Views](#views)
- [Data Methodology](#data-methodology)
- [Tech Stack](#tech-stack)
- [Theme System](#theme-system)
- [Getting Started](#getting-started)
- [Scripts](#scripts)
- [Deployment](#deployment)
- [Repository](#repository)
- [Contributing](#contributing)
- [Acknowledgments](#acknowledgments)

## Features

- Pass rate, ranking and gap for all five engines at a glance.
- Run-over-run history with 5 to 100 aligned runs.
- Folder-level view of where Ladybird fails and how far behind it is.
- Every view and folder has its own URL.
- Color-blind-safe browser colors, light and dark modes, and optional visual styles.

## Views

- **Progress**: passing subtests over time for every browser.
- **Momentum**: Ladybird's change between runs, with a 5-run average.
- **Parity**: how far each browser is ahead of or behind Ladybird over time.
- **Directories**: sunburst of failures per top-level folder, plus Ladybird's largest gaps.
- **Explorer**: browse, filter and sort the test tree; files open on wpt.fyi.

## Data Methodology

Data comes from the public [wpt.fyi API](https://wpt.fyi/api). No API key is required.

1. Fetch the latest `N` aligned SHAs (`5`, `25`, `50`, `100`): revisions that all five browsers ran.
2. For the newest, load each browser's full summary file. This feeds the overview, Directories and Explorer.
3. For older runs, total every result from the search endpoint. Totals are exact, not sampled, and are cached in `localStorage` because finished runs never change.

Every number uses one counting rule (`countResult` in `src/lib/wpt.ts`): a test without subtests counts as one subtest, matching wpt.fyi.
Loading and parsing happen in a web worker (`src/lib/wpt.worker.ts`).

## Tech Stack

- React 19, TypeScript, Vite 7, Tailwind CSS v4
- Lucide React icons, self-hosted Hanken Grotesk
- Hand-written SVG charts

## Theme System

The theme dialog offers **Style**, **Palette** and **Mode** (`light`, `dark`, `system`), stored in `localStorage` under `lbstatus.theme.v3`.
Styles and palettes live in `src/theme/themes.ts`.

## Getting Started

### Prerequisites

- Node.js 20.19+ or 22.12+
- npm 10+

### Install and run

```bash
npm install
npm run dev
```

App URL (default): `http://localhost:5173`

## Scripts

- `npm run dev`: Start local development server
- `npm run build`: Type-check and create production build
- `npm run preview`: Preview production build locally
- `npm run lint`: Run ESLint
- `npm test`: Run unit tests

## Deployment

Build static assets:

```bash
npm run build
```

Deploy the generated `dist/` directory to any static host. Pushes to `main` deploy to GitHub Pages after lint and tests pass.

## Repository

- Source code: https://github.com/wfinken/ladybirdstatus

## Contributing

Issues and pull requests are welcome. For changes that alter behavior or UX, include a short description of the problem and the expected outcome.

## Acknowledgments

- [Ladybird](https://ladybird.org/)
- [Web Platform Tests](https://web-platform-tests.org/)
- [wpt.fyi](https://wpt.fyi/)
