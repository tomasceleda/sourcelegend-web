# The logo — design

The mark of SourceLegend: the banner it already has, in colours and with a sign that suit the name. Brainstormed with the owner
on 2026-12-02, with mockups.

## Why

*SourceLegend* sounds medieval, a legend told on a banner, and the owner wants the mark to play that joke. The pale blue banner
with a `>` did not: blue is not a heraldic colour, it was the same blue as every link and button on the site, and it looks generic
(user decision, 2026-12-02).

## Goals, non-goals

- **Goals:** a banner in heraldic colours that still says *code*, readable from the 512px OAuth logo down to the 16px browser
  tab, and at home on the site as it is.
- **Non-goals:** the site's palette. Its accent stays blue (`--accent`, `--band-accent` in `site.css`); only the mark changes
  (user decision, 2026-12-02). The wordmark and the banner's shape stay as they are.
- **Anti-goals:** a sign that turns into a smudge at tab size (the curly `{}` does, below 24px: seen in the mockups).

## The mark

- **The banner:** today's shape (`M5.5 2.5h13a1 1 0 0 1 1 1V22L12 17.5 4.5 22V3.5a1 1 0 0 1 1-1z`, 24×24), in **wine
  `#8E2232`** (user decision, 2026-12-02). Chosen over crimson, forest green and emerald: wine and gold beside the site's
  blue read as navy, red and gold, the coat-of-arms trio, and quieter than crimson.
- **The sign:** **curly braces `{ }` in gold `#E3B54C`**, a stroke of 1.7 with round caps and joins (user decision,
  2026-12-02). Chosen over `>`, `>_`, angular braces and a serif `S`.
- **Two versions** (user decision, 2026-12-02):
  - **Braces**, wherever the mark is 22px or more: the OAuth logo and the site header.
  - **Stripe**, for the browser tab: the plain wine banner with a gold band across it (`x 4.5, y 6, 15 × 3.2`), since the
    braces do not survive 16px.

Braces path *(builder's call, as in the mockups)*:
`M10.3 5.5C8.9 5.5 8.5 6.2 8.5 7.3V9c0 .6-.5 1-1.2 1 .7 0 1.2.4 1.2 1v1.7c0 1.1.4 1.8 1.8 1.8`
`M13.7 5.5c1.4 0 1.8.7 1.8 1.8V9c0 .6.5 1 1.2 1-.7 0-1.2.4-1.2 1v1.7c0 1.1-.4 1.8-1.8 1.8`.

## Where it goes

| Place | Version | File |
|-------|---------|------|
| OAuth apps' logo, 512 / 215 / 120 px, on the navy square `#141B2B` as today | braces | `oauth-logo/sourcelegend.svg` → `sourcelegend-{512,215,120}.png` |
| Site header, beside the name, 26px (22px on a phone) | braces (user decision, 2026-12-02) | `function/pages/_frame.html`, `function/assets/site.css` |
| Browser tab | stripe | `function/assets/icon.svg` |
| The app's sidebar, beside the name, 22px | braces | the product's `web/src/app/shell/icon.ts` (`mark`), `web/src/styles.css` |
| The app's browser tab | stripe | the product's `web/public/favicon.svg` |

The app's two are changed in the product's own session, which records it against its D52 (*Logo:* a bookmark with a prompt
chevron); this repository is read-only there.

In `site.css` the mark gets its own tokens, `--mark-banner` and `--mark-sign`, the same in both themes, in place of
`--band-accent` and `--band` on `.mark-bg` and `.mark-fg` *(builder's call)*: the band is dark in both themes, and the blue
tokens stay for links and buttons.

## Approaches

How the OAuth PNGs are made; today they have no source and no script.

1. **An SVG source and a render command** — `oauth-logo/sourcelegend.svg`, rendered to the three PNGs by the headless Chrome
   in the container, the one-line command in `oauth-logo/README.md`. A later change edits the SVG and reruns it. **Chosen**
   (user decision, 2026-12-02).
2. PNGs only, rendered once — as little to keep, but the next change starts from a picture again.
3. A render script in `capture/` on its Playwright — more machinery than three images need, in a folder about the clips.

## Left to the builder

- The exact render command and any PNG compression.
- Whether `oauth-logo/README.md` also says where each size is uploaded (Google 120, Microsoft 215, GitHub any) — and the
  upload itself is the owner's, like registering the apps (`terraform/README.md`, section 3).
- A line in the site design and the presentation design that the mark is this design's (the presentation design calls it
  "the bookmark mark").
