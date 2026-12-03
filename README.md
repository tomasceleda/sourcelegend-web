# SourceLegend's site

The public side of SourceLegend: the page that presents and installs it, the registration, the download links and the record of
installs and use. One Azure Function app serves it all; the product calls it at `<base>/install.sh`, `<base>/latest.json`,
`<base>/early.json` and `<base>/d/<file>`. The product itself is closed source and lives elsewhere: nothing of this repository goes
into a release.

## Layout

```
function/         the Function app (Node 24, TypeScript, its own package.json)
  src/            the router and the routes: downloads, pages, sign-in, the typed email; azure/ holds the Azure adapters
  pages/          the frame (_frame.html) and one body per page
  assets/         the pages' stylesheet, script, fonts, images and clips
  scripts/        local.ts, the local runner; package.ts, which builds the zip Azure runs
  test/           the tests, over in-memory fakes
capture/          records the clips and checks the pages in a browser (its own package.json and README)
terraform/        the Azure side, with its README
docs/specs/       the designs
docs/plans/       the plans
```

## Working on it

Node 24 runs the TypeScript files directly. From the repository's root:

```sh
npm --prefix function install
npm --prefix function test             # every test
npm --prefix function run typecheck
```

**The local runner** serves the same router on this machine, without Azure, with the files of a release folder (for example the
product's `dist/`) in place of the storage container:

```sh
node function/scripts/local.ts --dir <folder> [--port <n>] [--as <provider>:<id>[:<email>]] [--providers github,google,aad]
```

It prints its address, then one JSON line per event and mail. `--as` signs in as that person when a sign-in button is used.
Pointing the product's install script at it (`SOURCELEGEND_RELEASE_URL=<the runner's address>`) runs an install end to end.

Like the Function on Azure, it reads the pages and assets once, at start. To see edits without restarting it by hand, let Node
restart it when a file changes:

```sh
node --watch-path=function/pages --watch-path=function/assets --watch-path=function/src --watch-path=function/scripts \
  function/scripts/local.ts --dir <folder> --port 4300
```

## Pages

Every page is one body in the shared frame. Designs: *The page* in
[docs/specs/2026-11-21-site-design.md](docs/specs/2026-11-21-site-design.md) and
[docs/specs/2026-11-22-presentation-design.md](docs/specs/2026-11-22-presentation-design.md).

**Adding a page** is adding `function/pages/<name>.html` (lowercase letters, digits and `-`, not a reserved name), whose first
line is `<!-- title: <the page's title> -->`; it is served at `/<name>`. Plain HTML: no inline `style` or `<script>`, no
request to another site, every `src` under `/assets/`. A link in the navigation is written into `function/pages/_frame.html`
by hand (with `data-page="<name>"`, which marks the current page); a body file does not appear there by itself.

**Two markers** name the media a page shows:

- `<!-- clip: <name> | <alt text> -->` shows `function/assets/clip-<name>.gif`, with `clip-<name>.png` as its still for
  reduced motion; `| eager` after the alt text loads it at once (Home's first clip).
- `<!-- still: <name> | <alt text> -->` shows `function/assets/still-<name>.png`.

Until its file exists a marker shows a "Clip to come" or "Image to come" box, and the *missing* test of
`function/test/pages.test.ts` ("the media still to be recorded are exactly these") lists every file still to be recorded: a
new clip is recorded with `capture/` ([capture/README.md](capture/README.md)) and then struck from that list. `capture/`
cannot make a still (`still-<name>.png`) yet; that is still to be added to it.

**The layout check** opens the seven pages in the installed Chrome at 1366×768 and 390×844, light and dark, and fails on a
page that scrolls sideways, a first screen of Home that does not fit 1366×768, a console error or policy violation, a request
to another site, or an asset that does not answer 200. It writes a screenshot of each view to `capture/out/pages/`
(gitignored). A new page goes into its list, `PAGES` in `capture/src/pages.ts`.

```sh
npm --prefix capture ci                # once: Playwright, using the installed Chrome; no browser download
npm --prefix capture run pages         # "28 views checked, 0 problems"
```

## Azure

Creating the Azure side, registering the OAuth apps, publishing the Function, uploading a release and the checks to do by hand
after the first `apply`: [terraform/README.md](terraform/README.md). All of it is the owner's to run.
