# NetLab Toolkit website

Source for the NetLab Toolkit site, built with [Eleventy (11ty)](https://www.11ty.dev/) and hosted on GitHub Pages.

## Preview locally

Requires Node 18 or newer.

```
git clone https://github.com/netlabtoolkit/github.io.git
cd github.io
git switch mock-site
npm install
npm start
```

Then open http://localhost:8080. The site rebuilds and reloads as you edit files.

## Project layout

- `src/` holds pages (Markdown) and layouts (`src/_includes/`)
- `eleventy.config.js` is the Eleventy configuration
- `_site/` is the build output (not committed)

## Adding a page

Create a `.md` file in `src/` with front matter at the top:

```
---
title: Page title
layout: layouts/page.njk
---
```

## Build

`npm run build` writes the finished site to `_site/`.
