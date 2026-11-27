# The presentation's pages: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** the site presents SourceLegend: a new Home, the Features summary and its five articles, in the SourceLegend look,
with every recorded clip shown and a placeholder where a clip is still to be recorded.

**Architecture:** seven page bodies in `function/pages/`, served by the page route that exists. A body names its media with a
comment marker; `loadPages` turns a marker into the clip's markup when the file is in `function/assets/`, and into a
placeholder when it is not, so recording a clip later needs no edit of a page. The look is one stylesheet with the product's
colours and self-hosted IBM Plex fonts; nothing is inline, because the site's Content-Security-Policy is `default-src 'self'`.

**Tech Stack:** plain HTML and CSS in the existing frame, erasable TypeScript, `node --test` in `function/`; Playwright from
`capture/` for one layout check.

**Spec:** [docs/specs/2026-11-22-presentation-design.md](../specs/2026-11-22-presentation-design.md) (approved by the owner
2026-11-27), within [docs/specs/2026-11-21-site-design.md](../specs/2026-11-21-site-design.md) (*The page*). The wording of
every page is in [2026-11-27-presentation-texts.md](2026-11-27-presentation-texts.md), copied from the approved mockup.

**Not in this plan:** recording the clips and stills that are missing (the main clip, clips 4, 6, 8–12, the two other use
clips, the three stills). That is capture work with its own plan; some of it needs `generate`, which spends the owner's
Claude time and runs only on the owner's word. Nothing in this plan runs `npm run record` or `generate`, and no file
`function/assets/clip-*` is changed.

## Global Constraints

- The site plan's *Global Constraints* hold ([2026-11-21-site.md](2026-11-21-site.md)): erasable TypeScript, relative imports
  end in `.ts`, no new runtime or development dependency in `function/`, every value put into a page goes through `esc()`,
  conventional commits ending with `Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`, tests listen on port 0.
- Work on the branch `build`, brought up to `main` first (`git switch build && git merge --ff-only main`). Merging into `main`
  waits for the owner's word. Commit only this plan's files: the working tree holds another session's uncommitted Terraform
  work.
- **No inline style and no inline script** in any page or in the frame: no `style="…"`, no `<style>`, no `<script>` with a
  body, no `on…=` attribute. The policy `default-src 'self'` would drop them. Inline `<svg>` is fine.
- **No request leaves the site:** no font service, no embed, no external image. Every `src`, `srcset` and stylesheet `url()`
  starts with `/assets/`.
- **The sections `#install`, the `{{register}}` block and `#sent-and-stored` of `home.html` keep their markup and text**, byte
  for byte, except the one sentence Task 3 adds to Install. What is sent and stored is promised in four places.
- The name is SourceLegend in every text. The product's own names stay: the `codestory` command, `CODESTORY_*`,
  `.claude/codestory-sources.md`, port 4320.
- Present as a feature only what the texts file says; add no claim of your own. Where the texts file and the design differ, the
  design wins.
- Page addresses and files: `/` `home.html`, `/features` `features.html`, `/feature-sessions`, `/feature-diffs`,
  `/how-it-works`, `/feature-issues`, `/feature-mcp` (each `<name>.html`). The texts file's links map to them
  (`Features.dc.html` → `/features`, `Feature-sessions.dc.html` → `/feature-sessions`, `Feature-diffs.dc.html` →
  `/feature-diffs`, `HowItWorks.dc.html` → `/how-it-works`, `Feature-issues.dc.html` → `/feature-issues`,
  `Feature-mcp.dc.html` → `/feature-mcp`, `Main.dc.html` → `/`, and the *Install* button → `/#install`).
- Not page text, so left out of the pages: the mockup's orange note ("Draft text, …"), every `Clip N · screenplay` line with
  the bullet points under it, the cards' numbers 1–3, and lines that start with `Image:`, `Clip:`, `Picture:` or `Main clip`.

**Media names** (a marker's name; the files are `clip-<name>.gif` with its still `clip-<name>.png`, and `still-<name>.png`):

| Mockup | Marker | Recorded | Alt text |
|---|---|---|---|
| Main clip | `clip: main` | no | SourceLegend explaining a pull request: the prompt, the diagram with its changes marked, the walk-through, the code and an issue |
| Clip 1 | `clip: ask` | yes | A question typed into SourceLegend, then the diagram of the change and its walk-through |
| Clip 2 | `clip: real-diff` | yes | A class diagram with added, removed and changed members marked, switched between Before, Changes and After |
| Clip 3 | `clip: walk-through` | yes | A walk-through stepped through, into a sequence diagram and on to the code of one call |
| Clip 4 | `clip: follow-up` | no | A follow-up question in the chat, and new steps appearing in the walk-through |
| Clip 6 | `clip: code` | no | A changed method opened from the diagram as an inline diff, a side-by-side diff and the final code |
| Clip 8 | `clip: review` | no | A session started with a code review, and its findings appearing as issues on the diagram |
| Clip 9 | `clip: issue` | no | An issue shown on its method, in the code and on a sequence diagram of a race |
| Clip 10 | `clip: decide` | no | A thread on an issue: a question to Claude, its answer, the decision and the Fix it mark |
| Clip 11 | `clip: ask-ai` | no | A question asked on a method of the diagram, and Claude's answer in a thread with a link into the code |
| Clip 12 | `clip: mcp` | no | Claude Code starting a SourceLegend session, and later fixing the issues marked there |
| Home, second use | `clip: concept` | no | A question about a part of an existing codebase, answered as a diagram and a walk-through |
| Home, third use | `clip: refactoring` | no | A refactoring discussed in a thread on the diagram of a change |
| Home, card 1 | `still: map` | no | The diagram of a change |
| Home, card 2 | `still: story` | no | A step of a walk-through |
| Home, card 3 | `still: decision` | no | An issue thread on a method |

Home's first use shows `clip: ask`; the texts file's "Clip: a pull request explained" is that one.

## Review Focus

1. **A marker's alt text with HTML in it** (`"`, `<`, `&`) comes out escaped in `alt` and `aria-label`. Test in Task 1.
2. **A marker with a bad name, or a marker left unreplaced**, fails loudly at load and is never served as a comment that hides
   a missing clip. Test in Task 1.
3. **A clip whose still (`.png`) is missing** still shows, without the reduced-motion source. Test in Task 1.
4. **Inline style or script slipping into a page**, which the browser drops silently under the policy, so the page looks
   broken only in a real browser. Test in Task 2, over every page and the frame.
5. **A link to a page or anchor that does not exist** (seven pages link to each other by hand). Test in Task 5, over every
   page.
6. **The first screen of Home on 1366×768, and a 390-pixel-wide screen:** the hero fits without scrolling, and no page
   scrolls sideways. Check in Task 6, in a real browser.

---

### Task 1: Media markers, the font type and a navigation link that is no page

**Files:**
- Modify: `function/src/pages.ts`
- Test: `function/test/pages.test.ts`

**Interfaces:**
- Produces, for the bodies of Tasks 3–5:
  - `<!-- clip: <name> | <alt> -->` and `<!-- clip: <name> | <alt> | eager -->`, alone on a line.
  - `<!-- still: <name> | <alt> -->`.
  - `Pages` gains `missing: string[]`: the asset file names the bodies asked for and `assetsDir` lacks (`clip-main.gif`,
    `still-map.png`), sorted, each once.
- Produces, for Task 2: a `.woff2` asset is served as `font/woff2`; a navigation link without `data-page` is always kept.

A recorded clip becomes exactly this (one line; the `<source>` only when `clip-<name>.png` exists; `loading="lazy"` unless
`eager`):

```html
<a class="clip" href="/assets/clip-ask.gif"><picture><source media="(prefers-reduced-motion: reduce)" srcset="/assets/clip-ask.png"><img src="/assets/clip-ask.gif" alt="…" width="1280" height="800" loading="lazy"></picture></a>
```

A missing clip: `<div class="clip clip-missing" role="img" aria-label="…">Clip to come</div>`.
A still: `<img class="still" src="/assets/still-map.png" alt="…" width="1280" height="800" loading="lazy">`, or
`<div class="still still-missing" role="img" aria-label="…">Image to come</div>`.

- [ ] **Step 1: Write the failing tests** in `pages.test.ts`, with `tempSite` (it copies the real frame and home, so give the
  temp site the bodies and assets each test needs):

```ts
test('a clip marker becomes the clip with its still for reduced motion', () => {
  const pages = tempSite({ 'a.html': '<!-- title: A -->\n<!-- clip: ask | A question typed -->\n' }, { 'clip-ask.gif': GIF, 'clip-ask.png': PNG });
  assert.equal(pages.bodies.get('a')!.html.trim(), '<a class="clip" href="/assets/clip-ask.gif"><picture><source media="(prefers-reduced-motion: reduce)" srcset="/assets/clip-ask.png"><img src="/assets/clip-ask.gif" alt="A question typed" width="1280" height="800" loading="lazy"></picture></a>');
  assert.deepEqual(pages.missing, []);
});
test('an eager clip has no loading attribute; a clip without its still has no source', …);   // 'clip: ask | x | eager', only the gif present
test('a clip that is not recorded is a placeholder and is listed as missing', …);            // html has 'class="clip clip-missing"', 'aria-label="x"', 'Clip to come'; missing deepEqual ['clip-main.gif']
test('a still marker becomes the image, or its placeholder', …);                             // both cases; missing ['still-map.png']
test('a marker\'s alt text comes out escaped', …);                                           // alt `"><img src=x> & co` → html includes '&quot;&gt;&lt;img src=x&gt; &amp; co', not '<img src=x>'
test('a marker with a bad name stops the load', () => assert.throws(() => tempSite({ 'a.html': '<!-- title: A -->\n<!-- clip: Ask_1 | x -->\n' }), /a\.html.*clip/));
test('a marker with no alt text stops the load', …);                                         // '<!-- clip: ask -->' and '<!-- clip: ask |  -->' throw
test('missing lists each file once, sorted, across pages', …);
test('a woff2 asset is served as font/woff2', …);                                            // like the gif test
test('a navigation link without data-page is kept on every page', …);                        // frame with '<a href="/#install">Install</a>' inside the nav markers: present on a page, never given aria-current
```

`GIF` and `PNG` are any few bytes (`new Uint8Array([71, 73, 70])`): the loader does not parse them.

- [ ] **Step 2: Run** `npm --prefix function test` — the new tests fail (markers are served as comments; `missing` is undefined).

- [ ] **Step 3: Implement in `pages.ts`.**
  - `ASSET_TYPES['.woff2'] = 'font/woff2'`.
  - `loadPages` reads the assets before the bodies and passes each body's HTML through
    `media(file: string, html: string, assets: Map<…>, missing: Set<string>): string`, which replaces every
    `<!-- (clip|still): … -->` comment. A name must match `/^[a-z0-9-]+$/` and the alt must be non-empty after trimming;
    otherwise `throw new Error(`${file}: bad clip marker "<the comment>"`)` (`still` likewise). Any comment that starts with
    `<!-- clip` or `<!-- still` and was not replaced throws the same way.
  - The alt goes through `esc()`.
  - `navigation()` needs no change if `NAV_LINK` only matches links with `data-page`; check it with the new test, and make the
    navigation stay whenever at least one link remains, with or without `data-page`.
  - `function/test/fakes.ts`: if it builds a `Pages` by hand, add `missing: []`.

- [ ] **Step 4: Run** `npm --prefix function test && npm --prefix function run typecheck` — all pass.

- [ ] **Step 5: Commit** `feat(function): pages name their clips and stills, shown when recorded`.

---

### Task 2: The frame and the SourceLegend look

**Files:**
- Modify: `function/pages/_frame.html`, `function/assets/site.css`, `function/assets/site.js`
- Create: `function/assets/plex-sans-400.woff2`, `plex-sans-500.woff2`, `plex-sans-600.woff2`, `plex-condensed-700.woff2`,
  `plex-mono-400.woff2`, `plex-LICENSE.txt`
- Test: `function/test/pages.test.ts`

**Interfaces:**
- Produces the classes the bodies of Tasks 3–5 use. Layout: `.hero` (`.hero-text`, `.hero-clip`, `.motto`, `.argument`,
  `.argument-last`, `.clip-note`), `.prose` (a reading column), `.cards` > `.card`, `.use` and `.use.flip` (clip beside text,
  sides swapped), `.tag` ("Most used"), `.band` > `.band-item` (the free/local/your Claude band), `.teaser` and
  `.teaser.flip`, `.article` (`.article-back`, `.lead`, `.article-nav`), `.section` (an article's `<section>`), `.row` and
  `.row.flip` (a clip beside its text inside an article), `.picture-missing`, `.honest` (the closing line of Features),
  `.more` (a "read more" link). Media: `.clip`, `.clip-missing`, `.still`, `.still-missing` from Task 1. Existing classes of
  Install, Register and *sent and stored* keep working.

- [ ] **Step 1: Write the failing tests.**

```ts
test('the navigation is Features, How it works and Install', async () => {
  // GET / on the real pages: the nav holds, in this order, href="/features", href="/how-it-works", href="/#install";
  // none of "/docs", "/videos"; on GET /features the Features link has aria-current="page" and Install has not.
});
test('no page and no frame carries inline style or script', () => {
  // over every body in loadPages(PAGES, ASSETS) and the frame: no / style=/i, no /<style/i, no / on[a-z]+=/i,
  // and every <script has a src and no body.
});
test('the stylesheet asks for nothing outside /assets and every font it names is there', () => {
  // every url(...) in site.css starts with /assets/ and names a file in function/assets; no "@import", no "http".
});
test('the stylesheet has both themes', () => {
  // site.css contains "prefers-color-scheme: dark" and defines, in :root and again in the dark block,
  // --bg, --surface, --lane, --ink, --ink-2, --ink-3, --line, --accent, --band.
});
test('the fonts together stay under 400 kB', …);
```

  Update *the first build shows no navigation*: a site with only `home.html` now shows the navigation with *Install* alone
  (rename the test to say so). *How it works* and *Features* are absent there because their bodies are.

- [ ] **Step 2: Run** `npm --prefix function test` — the new tests fail.

- [ ] **Step 3: The fonts.** In a scratch folder outside the repository: `npm pack @ibm/plex-sans @ibm/plex-sans-condensed
  @ibm/plex-mono`, unpack, and copy the **Latin-subset** `.woff2` of Sans Regular, Medium, SemiBold, Condensed Bold and Mono
  Regular under the names above (look for the split Latin files; the complete ones are several times larger and break the
  400 kB test). Copy one of the packages' `LICENSE.txt` (SIL Open Font License) to `plex-LICENSE.txt`: it ships in the package
  and is not served, since `.txt` is no asset type. This sends only the package names to the npm registry.

- [ ] **Step 4: The frame.** Replace the brand and the navigation; keep `<!-- nav -->` / `<!-- /nav -->`, the head and the
  footer as they are:

```html
<a class="brand" href="/"><svg aria-hidden="true" viewBox="0 0 24 24" width="26" height="26"><path class="mark-bg" d="M5.5 2.5h13a1 1 0 0 1 1 1V22L12 17.5 4.5 22V3.5a1 1 0 0 1 1-1z"/><path class="mark-fg" d="M9.5 7.5l3.5 3-3.5 3"/></svg>SourceLegend</a>
<!-- nav -->
<nav class="site-nav" aria-label="Pages">
<a href="/features" data-page="features">Features</a>
<a href="/how-it-works" data-page="how-it-works">How it works</a>
<a class="nav-install" href="/#install">Install</a>
</nav>
<!-- /nav -->
```

- [ ] **Step 5: The stylesheet.** Rewrite `site.css` to the mockup's look, keeping every selector the existing Install,
  Register, *sent and stored* and license markup uses.
  - Light tokens, exactly: `--bg: #F3F5F8; --surface: #FFFFFF; --lane: #E8ECF2; --ink: #18202C; --ink-2: #485467;
    --ink-3: #7A8699; --line: #D3DAE4; --accent: #2E5BCC; --accent-hover: #22469F; --warn: #C2570C; --band: #141B2B;
    --band-ink: #E6EBF2; --band-ink-2: #97A3B8`.
  - Dark tokens: take them from the product's own dark theme (search `/workspace/codestory/web/src` for its `color-scheme` or
    dark custom properties; read only). The header band stays dark in both themes.
  - `@font-face` for the five files, `font-display: swap`; body `'IBM Plex Sans', system-ui, sans-serif` 16px/1.5; headings
    `'IBM Plex Sans Condensed', 'Arial Narrow', sans-serif` 700; code `'IBM Plex Mono', ui-monospace, monospace`.
  - The header is the ink band, full width, 56px high, brand left and navigation right; `.nav-install` is the accent button.
  - `main` is as wide as the page; each section centres its content: 1180px for Home and the Features summary, 960px for an
    article and `.prose`. Side padding 40px, 16px below 600px wide.
  - `.hero`: two columns, text about one third and clip about two thirds, aligned centre; with the header it fits in 768px of
    height at 1366px of width. `.argument-last` is the most prominent of the four lines.
  - `.use`, `.teaser`, `.row`: a flex row that wraps, the clip `flex: 999 1 520px` (440px in `.row`) and the text
    `flex: 1 1 340px` (320px in `.row`), gap 32px; `.flip` puts the clip on the right and, when wrapped, still under its text.
  - `.clip img` and `.still`: `width: 100%; height: auto`, a 1px `--line` border, radius 10px. `.clip-missing`,
    `.still-missing`, `.picture-missing`: the same box at `aspect-ratio: 16 / 10` (`16 / 5` for the picture), `--lane`
    background, text centred in `--ink-3`.
  - Nothing may make a page wider than the screen: `img { max-width: 100% }`, `.command` and `pre` scroll inside themselves.

- [ ] **Step 6: A click on a clip opens it at full size in the page.** In `site.js`: for every `a.clip`, on click prevent the
  navigation and show the same GIF in one shared `<dialog class="clip-view">` created by the script; Escape and a click
  anywhere close it. Without the script the link opens the GIF itself, which is the fallback. Style `dialog.clip-view` and its
  `::backdrop` in `site.css`.

- [ ] **Step 7: Run** `npm --prefix function test && npm --prefix function run typecheck` — all pass.

- [ ] **Step 8: Commit** `feat(pages): the SourceLegend look, its fonts and the navigation`.

---

### Task 3: Home

**Files:**
- Modify: `function/pages/home.html`
- Test: `function/test/pages.test.ts`

**Interfaces:**
- Consumes: the markers of Task 1, the classes of Task 2.
- Produces: `id="install"` (the navigation and the band link to it), the page's `<h1>`.

The wording is *Page `home.html`* of the texts file and *Home, the first screen* and *Home, after a scroll* of the design.
Order of the body:

1. `<section class="hero">`: `<h1 class="motto">Agents write the code.<br>You read the legend.</h1>`, the four lines as
   `<p class="argument">` (the fourth also `argument-last`), then `<!-- clip: main | … | eager -->`, and under it
   `<p class="clip-note">Shortened. Recorded on <a href="https://github.com/App-vNext/Polly/pull/1579">a pull request of
   Polly</a>, an open-source library. <a class="more" href="/features">See all features</a></p>`.
2. *The slow part*, in `.prose`.
3. *A legend explains the map*: the sentence, then three `.card`s, each a `still:` marker, an `<h3>` and its paragraph.
4. *From one pull request to the whole architecture*: three `.use` blocks (the second `.flip`) with `clip: ask`,
   `clip: concept`, `clip: refactoring`; the first carries `<span class="tag">Most used</span>`; then the link to `/features`.
5. *Free, on your machine, with your own Claude*: `.band` with its three statements from the texts file and the link to
   `/how-it-works`.
6. The existing `#install` section, `{{register}}` and `#sent-and-stored`, unchanged, with one line added to Install after the
   existing note: `<p class="note">SourceLegend installs as the <code>codestory</code> command.</p>` (the design's *The
   name*; its wording is the owner's to change).

The old `.intro` section and its `.shot-placeholder` go.

- [ ] **Step 1: Write the failing tests.**

```ts
test('Home opens with the motto, the four lines and the main clip', async () => {
  // GET /: one <h1>, containing 'Agents write the code.' and 'You read the legend.';
  // the four lines in order: 'Agents write, test and review code fast.', 'People are there to make the decisions.',
  // 'To decide, you need to understand.', 'Understanding is now the bottleneck.';
  // the fourth is in an element with class argument-last; 'clip-main' or its placeholder comes before 'The slow part'.
});
test('Home has its sections in order', async () => {
  // the <h2> texts, in order: 'The slow part', 'A legend explains the map',
  // 'From one pull request to the whole architecture', 'Free, on your machine, with your own Claude', 'Install',
  // then the register block's heading and 'What SourceLegend sends and stores'.
});
test('Home never says the work is solved, and names no competitor', …);   // body does not match /solved/i
test('Home shows the recorded ask clip in its first use', …);              // '/assets/clip-ask.gif' present
test('the install line and the text on what is sent are as before', …);    // the #sent-and-stored section equals the one in git's previous home.html: keep its text as a constant in the test
```

  The existing home tests (*the install line…*, *says what is sent and stored*, the provider buttons) must keep passing
  unchanged.

- [ ] **Step 2: Run** the tests — the new ones fail.
- [ ] **Step 3: Write the body** as listed above.
- [ ] **Step 4: Run** `npm --prefix function test` — all pass.
- [ ] **Step 5: Commit** `feat(pages): Home presents the argument, the product and its uses`.

---

### Task 4: The Features summary

**Files:**
- Create: `function/pages/features.html`
- Test: `function/test/pages.test.ts`

**Interfaces:**
- Consumes: Tasks 1 and 2. Links to the five article addresses, which Task 5 makes; the link test is in Task 5.

Title comment `<!-- title: Features · SourceLegend -->`. Wording: *Page `features.html`* of the texts file. One `<h1>`
"Features" with its line, then five `<section class="teaser">` in this order, alternating `.flip` from the second:

| # | `<h2>` | Media | Link |
|---|---|---|---|
| 1 | Sessions and the main chat | `clip: ask` | `/feature-sessions` |
| 2 | Pull requests and git diffs | `clip: real-diff` | `/feature-diffs` |
| 3 | How it works | `<div class="picture-missing" role="img" aria-label="Your browser, the SourceLegend server, Claude Code and your repository, all on your machine">Picture to come</div>` | `/how-it-works` |
| 4 | Issues | `clip: issue` | `/feature-issues` |
| 5 | MCP | `clip: mcp` | `/feature-mcp` |

Each teaser: the heading, its paragraph, its points as a list, and `<a class="more" href="…">Read the article</a>`. The page
ends with `<p class="honest">` and the texts file's last line.

- [ ] **Step 1: Write the failing test.**

```ts
test('GET /features lists the five features in the owner\'s order, each linked to its article', async () => {
  // 200; title 'Features · SourceLegend'; the <h2> texts in order equal
  // ['Sessions and the main chat', 'Pull requests and git diffs', 'How it works', 'Issues', 'MCP'];
  // the hrefs of a.more in order equal ['/feature-sessions', '/feature-diffs', '/how-it-works', '/feature-issues', '/feature-mcp'];
  // contains 'It reads C# and TypeScript.'; the Features navigation link has aria-current="page".
});
```

- [ ] **Step 2: Run** it — 404.
- [ ] **Step 3: Write the body.**
- [ ] **Step 4: Run** `npm --prefix function test` — passes.
- [ ] **Step 5: Commit** `feat(pages): the Features summary`.

---

### Task 5: The five articles

**Files:**
- Create: `function/pages/feature-sessions.html`, `feature-diffs.html`, `how-it-works.html`, `feature-issues.html`,
  `feature-mcp.html`
- Test: `function/test/pages.test.ts`

**Interfaces:**
- Consumes: Tasks 1 and 2.

Each body is `<article class="article">` with: `<a class="article-back" href="/features">All features</a>`, the `<h1>`, the
`<p class="lead">`, then one `<section class="section">` per `###` heading of the texts file (its `<h2>`), and
`<nav class="article-nav" aria-label="Articles">` with *Previous: …* and *Next: …* in the order Sessions, Diffs, How it works,
Issues, MCP (the first has no previous, the last no next). Where the texts file has a `Clip N · screenplay` box, the section
holds `<div class="row">` (every second one in the article also `flip`) with the clip marker and, beside it, the text that
follows the box up to the next list; a `####` heading is an `<h3>`. Lists stay lists, `code` stays `<code>`, bold stays
`<strong>`.

| File | Title comment | Clips, in order |
|---|---|---|
| `feature-sessions.html` | `Sessions and the main chat · SourceLegend` | `ask`, `walk-through`, `ask-ai`, `real-diff`, `code`, `follow-up` |
| `feature-diffs.html` | `Pull requests and git diffs · SourceLegend` | `real-diff` (right after the lead) |
| `how-it-works.html` | `How it works · SourceLegend` | none; the `picture-missing` box of Task 4 after the lead |
| `feature-issues.html` | `Issues · SourceLegend` | `review`, `issue`, `decide` |
| `feature-mcp.html` | `MCP · SourceLegend` | `mcp` (right after the lead) |

- [ ] **Step 1: Write the failing tests.**

```ts
const ARTICLES = [
  ['feature-sessions', 'Sessions and the main chat', ['Organised into sessions', '1. Start a session by asking a question', '2. See the diagrams', '3. Ask follow-up questions']],
  ['feature-diffs', 'Pull requests and git diffs', ['Start a session: select a pull request, or prompt it', 'Git: select a branch or a pull request', 'Configure branches and diffs', 'Update on new changes']],
  ['how-it-works', 'How it works', ['The server', 'How it uses your local Claude', 'It runs Claude in your project', 'No extra setup', 'A local database stores the sessions', 'Git diff highlights the changes', 'A language server is optional']],
  ['feature-issues', 'Issues', ['Start with a code review', 'Issues are displayed', 'Ask AI follow-up questions', 'Answer them', 'Mark them for Claude to fix']],
  ['feature-mcp', 'MCP', ['How to use it from Claude', 'Starting a session', 'Fixing issues']],
] as const;

test('each article has its title, its sections in the owner\'s order, and its neighbours', async () => {
  // for each: 200; one <h1> with the name; the <h2> texts equal the list; 'All features' links /features;
  // .article-nav links the previous and the next of ARTICLES by address, and nothing else.
});
test('the articles carry nothing of the mockup\'s scaffolding', …);   // no body contains 'screenplay', 'Draft text', 'To write', '.dc.html'
test('the articles keep the product\'s own names', …);                // /feature-mcp contains 'codestory plugin install' and '.claude/codestory-sources.md'; /how-it-works contains '4320'
test('every link on every page leads somewhere', async () => {
  // for every page of loadPages(PAGES, ASSETS): every href and src that starts with '/' is 200 through route(),
  // and for '/x#id' or '#id' the target page's HTML has id="id"; other hrefs start with 'https://' or 'mailto:'.
});
test('the media still to be recorded are exactly these', () => {
  assert.deepEqual(loadPages(PAGES, ASSETS).missing, ['clip-ask-ai.gif', 'clip-code.gif', 'clip-concept.gif', 'clip-decide.gif', 'clip-follow-up.gif', 'clip-issue.gif', 'clip-main.gif', 'clip-mcp.gif', 'clip-refactoring.gif', 'clip-review.gif', 'still-decision.png', 'still-map.png', 'still-story.png']);
});
test('every clip is within its budget and has its still', () => {
  // each function/assets/clip-*.gif: at most 2 MB (clip-main.gif 4 MB) and a .png beside it; all clips together under 30 MB.
});
```

  The *missing* test is a tripwire on purpose: whoever records a clip removes its name there.

- [ ] **Step 2: Run** the tests — they fail (404s).
- [ ] **Step 3: Write the five bodies** from the texts file.
- [ ] **Step 4: Run** `npm --prefix function test && npm --prefix function run typecheck` — all pass.
- [ ] **Step 5: Commit** `feat(pages): the five feature articles`.

---

### Task 6: The layout check in a browser, and the documents

**Files:**
- Create: `capture/src/pages.ts`
- Modify: `capture/package.json` (script `"pages": "node src/pages.ts"`), `.gitignore` (`capture/out/`), `capture/README.md`, `README.md`,
  `docs/specs/2026-11-21-site-design.md`, `docs/specs/2026-11-22-presentation-design.md`, `CLAUDE.md`

**Interfaces:**
- Consumes: the seven pages; `function/scripts/local.ts`, which serves the site locally (read it for how it starts and on
  which port; give it a free port of its own).

- [ ] **Step 1: Write `capture/src/pages.ts`.** It starts the local site, and with Playwright's installed Chrome opens each of
  the seven addresses at 1366×768 and at 390×844, in the light and the dark colour scheme. It fails, naming the page and the
  size, when:
  - `document.documentElement.scrollWidth` is greater than the window's width;
  - on `/` at 1366×768, the bottom of `.hero` is below 768;
  - the console reports an error or a Content-Security-Policy violation, or a request goes to another origin;
  - a request for `/assets/…` answers anything but 200.

  It writes one screenshot per page, size and scheme into `capture/out/pages/` (gitignored) and prints where. It starts no
  product and no Claude.

- [ ] **Step 2: Run** `npm --prefix capture run pages`. Expected: `28 views checked, 0 problems`. Fix the stylesheet or a body
  until it is, then look at the screenshots of `/`, `/features` and `/feature-sessions` in both schemes yourself and compare
  them with the mockup's structure.

- [ ] **Step 3: The documents.**
  - `docs/specs/2026-11-21-site-design.md`, *The page*: the navigation is *Features*, *How it works* and *Install*, listed in
    the frame, and a body file no longer appears in it by itself; the home page opens with the presentation; videos are
    hosted on the site as GIFs; the assets route also serves `gif` and `woff2`. Mark each *(changed by the presentation's
    design, 2026-11-27)*.
  - `docs/specs/2026-11-22-presentation-design.md`: *The name*: the pages write the name out, as the install pages do, since
    the rename of 2026-11-26 was one search *(builder's call, replacing "one value the Function fills in")*. *Order of work*:
    step 2 is built; say that media markers show a clip once its file exists. *Left to the builder*: the budget check lives in
    `function/test/pages.test.ts`.
  - `README.md` and `capture/README.md`: how to add a page, the two markers, `npm --prefix capture run pages`, and that the
    *missing* test lists what is still to be recorded.
  - `CLAUDE.md`: under *The presentation*, one line that the pages are built and where their design and plan are; the stale
    "State on 2026-11-22" line goes.

- [ ] **Step 4: Run** `npm --prefix function test && npm --prefix function run typecheck && npm --prefix function run package`
  — all pass; the package builds.

- [ ] **Step 5: Commit** `feat(capture): a browser check of the pages' layout, and the documents`.

- [ ] **Step 6: Stop and report** to the owner: the pages are on `build`; what is missing (the thirteen media of Task 5's
  test); the sentence "SourceLegend installs as the `codestory` command" and the motto are theirs to settle; publishing the
  Function and merging into `main` are the owner's steps.
