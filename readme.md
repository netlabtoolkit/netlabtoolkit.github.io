# NetLab Toolkit website

Source for the NetLab Toolkit site, built with [Eleventy (11ty)](https://www.11ty.dev/) and hosted on GitHub Pages.

## Preview locally

Requires Node 18 or newer.

```
git clone https://github.com/netlabtoolkit/netlabtoolkit.github.io.git
cd netlabtoolkit.github.io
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

## Search

Site search uses [Pagefind](https://pagefind.app). After every build (including `npm start`), Pagefind indexes the finished pages in `_site/` and writes its search files to `_site/pagefind/`. There is no separate step and no server: it runs entirely in the browser, so it works on GitHub Pages.

- Only the main content of each page is indexed (the `<main data-pagefind-body>` element in `src/_includes/layouts/base.njk`), not the header, menus or footer.
- Add `data-pagefind-ignore` to any element that shouldn't show up in search results.
- The label above each result (Widget, Download, Docs…) comes from `searchSection` in a page's front matter or folder data file.
