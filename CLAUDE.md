# SourceLegend's site

The public side of SourceLegend, at sourcelegend.ai: the pages that present the product and install it, the registration, the download links and the
record of installs and use. The product lives in `/workspace/codestory` and is closed source: this repository holds none of its
source, and nothing of this repository goes into a release.

The site has two halves:

- **The install side**: routes, registration, downloads, tracking and the Azure host as Terraform. Designed in
  [docs/specs/2026-11-21-site-design.md](docs/specs/2026-11-21-site-design.md), planned in
  [docs/plans/2026-11-21-site.md](docs/plans/2026-11-21-site.md). The product relies on *The site and its contract* in
  `/workspace/codestory/docs/superpowers/specs/2026-11-21-package-design.md`; where it and this repository's design differ, the
  **contract** wins.
- **The presentation**: what SourceLegend is good for, feature highlights, videos and short animations. Its pages are built
  (Home, `/features` and five articles, 2026-11-27): designed in
  [docs/specs/2026-11-22-presentation-design.md](docs/specs/2026-11-22-presentation-design.md), planned in
  [docs/plans/2026-11-27-presentation.md](docs/plans/2026-11-27-presentation.md) with their texts in
  [docs/plans/2026-11-27-presentation-texts.md](docs/plans/2026-11-27-presentation-texts.md).

## LinkedIn posts

`linkedin/` holds the owner's LinkedIn strategy, the facts a post may state, the owner's voice and the log of posts; the skill
`/linkedin-post` turns the owner's raw notes into a post. Designed in
[docs/specs/2026-12-04-linkedin-design.md](docs/specs/2026-12-04-linkedin-design.md), planned in
[docs/plans/2026-12-05-linkedin.md](docs/plans/2026-12-05-linkedin.md). When a page of the site changes what the product is
said to do, cost or need, `linkedin/facts.md` changes with it.

## The name

The product is **SourceLegend**, at the domain **sourcelegend.ai** (owner's decision, 2026-11-26). *Code Story* and `codestory`
were its working name: rename every occurrence you meet to SourceLegend (`sourcelegend` in lowercase). Leave only what still has to match something real:

- **The folders**: the product's `/workspace/codestory` and this repository's `/workspace/codestory-site`, the owner's to move.
- **Dated plans and research**, which are records (here `docs/plans/`; in the product, as its D56 says).

The product itself is renamed too (its D56, 2026-11-27): the `sourcelegend` command, `SOURCELEGEND_*` settings, the package
`sourcelegend-<version>.tar.gz`, `~/.sourcelegend` and `sourcelegend.db`; its texts on what is sent and stored say SourceLegend.

The domain goes on through Terraform's `domain` variable (`terraform/README.md`, section 2a); until the owner applies it, the
site answers at `https://<prefix>-site.azurewebsites.net` alone.

## Product sources for the presentation

Read them in `/workspace/codestory`, which is read-only from here:

- `CLAUDE.md` (first paragraph) and `README.md`: what the product is, in brief.
- `specs/spec0.md`: the product and its user stories.
- `docs/features_summary.md`: the pitch for explaining and reviewing pull requests, written for sales.
- `specs/diagram_features.md`: how the diagram behaves.
- `specs/decisions.md`: D1–D52, the record of what is built and what is deferred. Present as a feature only what it records as
  built; `ideas.md` and deferred items are wishes.
- `docs/research/2026-10-22-market-and-name.md` and `2026-10-18-prior-art.md`: competitors and positioning. Their names are
  from before the rename (*The name*, below).

## Screenshots, videos and animations

- **Public media show public code.** `/workspace/fs`, and every fixture in the product (`shared/fixtures/`, the e2e specs, `poc0/`,
  `.scratch/img/`), show Roivenue's private code. Capture the product on an open-source repository instead.
- The product runs locally (its README, *Run*) at `127.0.0.1:4320`; port 4200 belongs to another app. A real session spends Claude
  time. The fake claude (`SOURCELEGEND_CLAUDE_BIN=server/test/fake-claude.mjs`) spends none but answers only with the private fixtures.
- Capture scripts and the media they make live in this repository.
- Videos are GIFs on the site itself, made by `capture/` (the site design, *The page*): no video site's embed, whose cookies
  the privacy policy would have to mention.

## Pages

The design's *The page* binds every page, the presentation's included: plain HTML and CSS, no framework, no analytics but Google
Analytics behind the cookie bar's consent (owner's decision, 2026-12-02), light and dark themes, one shared frame
(`function/pages/_frame.html`) around one body per page (`function/pages/<name>.html`), and the reserved names that can never
be a page. A presentation idea that needs more (a framework, an animation library, a third-party
embed) is the owner's decision, recorded in the design with its date.

## Rules

- **The owner's steps:** `az login`, `terraform apply` and `destroy`, registering an OAuth app, publishing the Function, uploading a
  release, creating a git remote, pushing. Write their commands into the README and stop there.
- **The contract stays as it is:** its addresses, its query (`?v=&id=&ref=&src=&os=`) and its version file. An install line
  already on someone's machine keeps working.
- **What is sent and stored is promised in four places:** this site's page, the product's install script, the app's Settings and
  the license. They say the same; a change to the page's text is a change the owner makes in the product too.
- **Secrets live only in the gitignored `terraform.tfvars`** (and the state file); the committed example has empty values.
- Code style, dependencies, commits and the branch to work on: the plan's *Global Constraints*.

## Docs

Designs go in `docs/specs/<date>-<topic>-design.md`, plans in `docs/plans/<date>-<topic>.md`. A design marks where each
decision came from: *(user decision, 2026-11-21)* for the owner's, *(builder's call)* for yours.
