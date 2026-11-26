# capture

Makes the site's clips: GIFs of about ten screenshots of the real product, recorded on the public demo pull request
(Polly #1579, with its real review comments in `src/review-1579.md`). Design: [../docs/specs/2026-11-22-presentation-design.md](../docs/specs/2026-11-22-presentation-design.md),
*How the clips are made*.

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
