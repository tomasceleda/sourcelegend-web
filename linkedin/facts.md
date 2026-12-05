# Facts a LinkedIn post may state

A post states about SourceLegend only what is here, in these words or plainer ones. Each fact names its source in parentheses;
when a source changes, this file changes with it. Paths starting with `function/` are in this repository; the product is at
`/workspace/sourcelegend`.

## The product

- The name is **SourceLegend**, at **sourcelegend.ai**. (`CLAUDE.md`, *The name*)
- The motto: "Agents write the code. You read the legend." (`function/pages/home.html`)
- What it is, in two sentences: SourceLegend draws the code as a map and gives you the legend to read it: a diagram of the
  classes involved, and a walk-through that explains it step by step. Ask about a pull request, a branch or any part of a
  codebase. (`function/pages/home.html`, *A legend explains the map*)
- The short form for a post: "an interactive map and walk-through of a pull request, so you understand the change before you
  judge it". (the first post, `linkedin/posts/2026-12-04-ai-coding-summit.md`)
- It needs Linux, macOS or WSL, git and Claude Code. (`function/pages/home.html`, *Install*)
- It reads C# and TypeScript. Today it is for one person, on their own machine. (`function/pages/features.html`, last line)
- It is installed with one line from sourcelegend.ai. A post links the site and does not quote the install line. (`function/pages/home.html`, *Install*)

## The argument

Home's four lines, verbatim (`function/pages/home.html`):

1. Agents write, test and review code fast.
2. People are there to make the decisions.
3. To decide, you need to understand.
4. Understanding is now the bottleneck.

The key line as a post says it, alone on its line: "Understanding is the bottleneck now."

The longer telling (`function/pages/home.html`, *The slow part*): writing, testing and reviewing got fast; one thing did not,
understanding. When you wrote the code yourself, understanding came with the work. Now that an agent writes it, understanding
is the slowest step left. You can read everything, you can merge code you don't understand, or understanding has to get faster.

## Features

One feature per "try it" post. Names and sentences are the Features page's (`function/pages/features.html`); the clips are in
`function/assets/`.

- **Sessions and the main chat.** Ask a question and a session starts. The answer is a story in steps, and every step has its
  diagrams. You can ask follow-up questions, and ask AI on any item of a diagram. Article: `sourcelegend.ai/feature-sessions`.
  Clips: `clip-ask.gif` (a question, then the diagram and its walk-through), `clip-walk-through.gif`, `clip-ask-ai.gif`,
  `clip-follow-up.gif`, `clip-code.gif` (a changed method opened from the diagram as a diff), `clip-concept.gif` (a question
  about an existing codebase).
- **Pull requests and git diffs.** Start a session on a pull request or a branch, and the diagrams show what changed: added,
  removed and changed code is marked from the real diff, with Before, Changes and After. Article: `sourcelegend.ai/feature-diffs`.
  Clip: `clip-real-diff.gif`.
- **Issues.** Start with a code review. Its findings are shown as issues on the diagrams, where you can see what each is about.
  Ask follow-up questions, decide how to fix an issue and mark it to fix. Article: `sourcelegend.ai/feature-issues`.
  Clips: `clip-review.gif`, `clip-issue.gif`, `clip-code-review.gif`.
- **MCP.** SourceLegend sees only your code. Start a session from Claude Code and it brings what SourceLegend cannot see, such
  as the pull request's description or the ticket, and later fixes the issues you decided on. Article: `sourcelegend.ai/feature-mcp`.
  Clip: `clip-mcp.gif`.
- **How it works.** A small server on your machine that runs your own Claude Code inside your project. It sees your CLAUDE.md,
  rules and context with no extra setup; sessions are kept in a local database. Article: `sourcelegend.ai/how-it-works`.
  Picture: `still-how-it-works.png`.
- The whole product in one clip: `clip-main.gif` (a pull request explained: the prompt, the diagram with its changes marked,
  the walk-through, the code and an issue). (`function/pages/home.html`)
- The clips are recorded on Polly, an open-source library; most show one of its pull requests. (`function/pages/home.html`)

## The owner's story

The paragraph a bridge post reuses, told the same way each time. The owner's notes of 2026-12-04 say "I really struggled with
the problem. So I created my [...] project for it... and it is free"; the two sentences below are Claude's wording of that
struggle, from the first post's drafts, **for the owner to confirm once** (`linkedin/posts/2026-12-04-ai-coding-summit.md`):

- The owner struggled with the problem themselves: their agents wrote more than they could follow.
- They approved pull requests they did not really understand.
- So they built SourceLegend for it. The phrase: "I'm building SourceLegend for it."

## Free

- "SourceLegend costs nothing to install and nothing to use." (`function/pages/home.html`, *It is free*)
- It runs on your machine, next to your repository. There is no SourceLegend server that reads your code. (same, *It runs locally*)
- The answers come from the Claude Code installed on your machine, with the subscription you already pay for; what it uses
  counts against your own plan. (same, *It uses your Claude Code*; `function/pages/how-it-works.html`)
- The rule: a post that says "free" says where it runs too. The sentence: "It's free and runs on your machine, with your own
  Claude."

## Links

Bare, as written here: no `https://`, no `utm` tags (the owner's decision, 2026-12-05).

- `sourcelegend.ai`
- `sourcelegend.ai/features`
- `sourcelegend.ai/feature-sessions`, `sourcelegend.ai/feature-diffs`, `sourcelegend.ai/feature-issues`, `sourcelegend.ai/feature-mcp`
- `sourcelegend.ai/how-it-works`

## Names

- SourceLegend, one word, capital S and L. Claude Code. Pull request, not PR, in a post's running text.
- The owner is the founder of SourceLegend and writes in the first person.
- The Company Page on LinkedIn is named SourceLegend. **It does not exist yet** (2026-12-05); when the owner says it does,
  this line changes and posts tag it as `@SourceLegend`.

## Events

- **AI Coding Summit Berlin** (listed by GitNation), two days: 2026-12-04 in Berlin and 2026-12-07 online. The owner was there in person on
  2026-12-04 and first called it "agentic coding summit". In-person schedule: `aicodingsummit.com/berlin/schedule-offline`;
  talks: `gitnation.com/events/ai-coding-summit-berlin/talks`. No official hashtag found on 2026-12-05.
  - 2026-12-04 was a Friday. The in-person schedule lists only that day; the online schedule
    (`aicodingsummit.com/berlin/schedule`) lists 2026-12-07 too. (read 2026-12-04 and 05)

## Hashtags

- `#AICodingSummit`: unconfirmed, a guess from the event's X account `@AICodingSummit`. (2026-12-05)

## Not to say

- A feature the Features page does not present, anything from the product's `ideas.md`, anything its `specs/decisions.md`
  records as deferred.
- A comparison with a named competitor.
- Aitee Creative, the legal entity, as the product's name or brand.
- "Hobby project" or "side project". (the owner's decision, 2026-12-05)
- Anything about what SourceLegend sends and stores beyond "the details are at sourcelegend.ai/privacy".
- That it is open source: it is closed source and free to use. (`function/pages/license.html`)
- "Free forever", or any promise about its future price: this version is free of charge, and later versions may come with
  other terms, including paid ones. (`function/pages/license.html`)
- "Nothing leaves your machine": your code is not sent to SourceLegend, but the app checks for updates once a day and the
  install is recorded. Say "there is no SourceLegend server that reads your code". (`function/pages/privacy.html`, Home)
- A number of users, installs or customers.
