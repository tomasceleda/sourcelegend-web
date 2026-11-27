# capture

Makes the site's clips: GIFs of about ten screenshots of the real product, recorded on the public demo pull request
(Polly #1579, with its real review comments in `src/review-1579.md`). Design: [../docs/specs/2026-11-22-presentation-design.md](../docs/specs/2026-11-22-presentation-design.md),
*How the clips are made*. It also checks the site's pages in a browser (`npm run pages`, below).

```bash
npm install                      # Playwright (uses the installed Chrome), gifenc, pngjs; no browser download
npm run setup                    # ~/.cache/sourcelegend-capture/: the demo repository and the product's home
npm run generate                 # SPENDS CLAUDE TIME: the owner's word first. One real session, its review pasted, then data/home.tar.gz
node src/generate.ts --dry       # the same clicks with a claude that fails: spends nothing
npm run record                   # free, any number of times: function/assets/clip-*.gif and clip-*.png
node src/record.ts ask           # one clip; CAPTURE_FRAMES=<dir> also writes each frame as a PNG
npm run view                     # the stored session in the app, no Claude: http://127.0.0.1:4381 (CAPTURE_PORT=<port> for another)
npm run add -- "<question>"      # SPENDS CLAUDE TIME: a follow-up in the stored session, kept in src/follow-ups.json
npm run view -- --claude         # SPENDS CLAUDE TIME when asked: the app with real Claude; changes stay in the working home
npm run pages                    # free: the layout check of the site's pages, screenshots in out/pages/ (gitignored)
```

`CAPTURE_DEMO=<name>` picks the demo pull request for every command (`src/config.ts`, `demos`): `polly` (the default, Polly
#1579, the one the clips show) or `rabbitmq` (RabbitMQ .NET client #1971, review in `src/review-1971.md`, questions in
`src/follow-ups-1971.json`, kept data in `data/rabbitmq/`, working folder `~/.cache/sourcelegend-capture/rabbitmq/`).

- The product runs from `/workspace/codestory` on port 4381, unchanged; its data goes to the working folder, which lies outside
  any git repository (the product refuses one inside).
- `record` runs the product with `src/no-claude.sh` as `claude`: a call is logged and fails, and the recording then fails.
- `data/sessions.json` names the stored session and the product commit it was made with. If a later product cannot open
  the stored data, `generate` has to run again, on the owner's word.
- A clip's story is in `src/clips/index.ts`: steps, each an action and how long its frame is held.

## Which media a page shows, and which are still to record

A page names its media by two markers (the site's [README](../README.md), *Pages*):

- `<!-- clip: <name> | <alt text> -->` shows `function/assets/clip-<name>.gif`, and its still `clip-<name>.png` to a reader
  who asks for reduced motion; `record` writes both.
- `<!-- still: <name> | <alt text> -->` shows `function/assets/still-<name>.png`.

A marker whose file does not exist yet shows a "Clip to come" or "Image to come" box. The *missing* test of
`function/test/pages.test.ts` ("the media still to be recorded are exactly these") lists every such file: it is the list of
what is still to be recorded, and a file recorded is struck from it. The test beside it keeps every recorded clip within its
budget and with its still.

## The layout check of the pages

`npm run pages` (or `npm --prefix capture run pages` from the repository's root) starts the site with
`function/scripts/local.ts` on a free port, with an empty release folder, and opens the seven pages in the installed Chrome at
1366×768 and 390×844, light and dark. It fails, naming the page, size and scheme, when a page scrolls sideways, Home's first
screen (`.hero`) ends below 768 on 1366×768, the console reports an error or a Content-Security-Policy violation, a request
goes to another site, or an `/assets/…` request answers anything but 200. Expected: `28 views checked, 0 problems`. It writes
one full-page screenshot per view to `out/pages/<page>-<width>x<height>-<scheme>.png` and starts no product and no Claude. A
new page goes into `PAGES` in `src/pages.ts`.
