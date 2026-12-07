# The presentation: Home, the Features summary and its five articles, and the clips

Design, 2026-11-22. This is the presentation half of the site: what the pages say about the product and the short videos that
show it. The install half (routes, registration, downloads, tracking, Terraform) is designed in
[2026-11-21-site-design.md](2026-11-21-site-design.md) and stays as it is, except for the three points under *What changes in the
install design*. The owner's notes that started this are in [../ideas.md](../ideas.md).

Each decision says where it came from: *(user decision, 2026-11-22)* or *(builder's call)*.

## Intent

A developer who works with coding agents opens the page and, without scrolling, reads one argument and sees the product
working. The argument is the owner's:

1. Agents made writing, testing and reviewing code fast.
2. People are there to make the decisions.
3. To decide, they need to understand.
4. Understanding is now the bottleneck.

The page states this as a problem of the trade, not as a pitch. It does not say "you need this product"; the clip beside the
text is the answer *(user decision, 2026-11-22: "maybe not put SourceLegend directly as 'you need it'. Maybe just explain it as
unresolved problem")*.

## Goals, non-goals, anti-goals

- **Goals.**
  - The first screen of Home holds the name, the motto, the four-line argument, the main clip and the link to Features, on a
    laptop screen without scrolling *(user decision)*.
  - Every feature on the Features summary has one short clip of the real product *(user decision: "each with a short gif like
    video")*, and an article of its own behind it.
  - All clips can be made again with one command when the product's look changes, without spending Claude time.
- **Non-goals.** A Why page of its own (dropped once the reasoning moved to Home). A view that compares two implementations. Documentation beyond the five articles. A blog. Sound or narration in clips.
  Clips of features that are not built. Comparison with competitors.
- **Anti-goals.**
  - A clip that shows private code, or a drawing of the product instead of the product.
  - A feature presented that `specs/decisions.md` in the product does not record as built.
  - Anything that breaks the page rules of the install design (plain HTML and CSS, no framework, no analytics, both themes) or
    adds a cookie. *(Google Analytics behind a cookie bar was added since, by the owner's decision of 2026-12-02: the install
    design, The page.)*
  - A diagram of the argument. Four versions were tried and rejected; the argument is told in words *(user decision: "I don't
    like the diagrams. Let's try to explain it with words")*.

## Constraints

- The page rules in the install design's *The page* bind both pages: one frame, one body per page, reserved names, every value
  through `esc()`.
- Public media show public code: clips are recorded on an open-source repository. The product reads C# and TypeScript only, so
  the repository is in one of those.
- A real session spends the owner's Claude time; recording must not.
- What the page promises about data sent and stored is one of four places that say the same. This design does not change that
  text.
- The contract's addresses, query and version files stay as they are, whatever the public name is.

## Approaches

How the clips get made was the one real choice.

1. **A script records the real product (chosen, user decision, 2026-11-22).** A script drives the product in a browser through
   each clip's story and saves a video. The demo sessions are generated once with real Claude and kept, so recording again is
   free. Most work up front; one command re-makes every clip, all with the same size, pace and theme.
2. **The owner records the screen by hand.** First clips within an hour, nothing to build. Every change of the product's look
   means recording again by hand, and a dozen clips differ in pace and size.
3. **Animations in HTML and CSS that imitate the product.** Sharp and tiny, but a drawing of the product that drifts from what
   it does.

The product's look is still changing (D52–D54 are all about it), which is why 1 was picked.

## The pages

`home.html` at `/` and `features.html` at `/features` *(user decision: a short Home in the manner of "C", combined with
"A")*, and five articles behind Features, one of them `how-it-works.html` at `/how-it-works` *(user decision, 2026-11-22:
"There needs to be 'How it works' documentation section that describes that it use local claude and how it should be used";
2026-11-25: it is one of the feature articles)*. The frame's navigation shows *Features*, *How it works* and *Install*;
*Install* jumps to the install section of Home.

### Home, the first screen

Text on the left, clip on the right; the clip takes about two thirds of the width *(user decision: layout "B", "make the video
bigger as it was")*. On a 1366×768 screen everything in this sketch is visible without scrolling.

```
SourceLegend                                               Features · Install
┌───────────────────────────┬──────────────────────────────────────────────┐
│ Agents write the code.    │                                              │
│ You read the legend.      │                                              │
│                           │        the main clip, about 30 seconds       │
│ Agents write, test and    │                                              │
│ review code fast.         │                                              │
│ People are there to make  │                                              │
│ the decisions.            │                                              │
│ To decide, you need to    │                                              │
│ understand.               │                                              │
│ Understanding is now the  │                                              │
│ bottleneck.               │                          See all features →  │
└───────────────────────────┴──────────────────────────────────────────────┘
```

- **The four lines** are the owner's, the last one word for word *(user decision: "Understanding is now the bottleneck")*. The
  last line is the most prominent of the four. Agents "made it fast", never "solved it" *(user decision: "rephrase solved to
  speed up")*.
- **The first three lines stress their key words** in bold and in the full ink colour, against the lines' softer grey:
  "**Agents** … **fast**", "**People** … **decisions**" and "**To decide** … **understand**" *(user decision, 2026-12-03)*. The words are
  `<strong>`, styled by `.argument strong` in `site.css` with the theme's `--ink`, so both themes follow.
- **The motto** plays with the name *(user decision: "it should play with the name")*. "Agents write the code. You read the
  legend." is the working motto: the owner said "maybe" to it and "also good" to "Every change has a legend." Both stay
  candidates; the motto is one line of the body and is the owner's to settle before the page is public.
- On a narrow screen the text comes first and the clip under it, full width *(builder's call)*.

### Home, after a scroll

1. **The longer argument**, in words *(user decision: "some more reasoning and argumentation on why can be below")*. Draft,
   approved in an earlier wording as "good enough for now" and since moved from "solved" to "fast":

   > **The slow part**
   >
   > Agents changed how software gets made. Most of what used to be slow is now fast:
   >
   > - **Writing code.** An agent implements in minutes what took days.
   > - **Testing.** An agent writes the tests first and keeps them passing.
   > - **Reviewing.** An agent reads every line and lists what it finds.
   >
   > One thing did not get faster: **understanding.**
   >
   > Someone still decides what gets merged, which finding matters and what to build next. That is you, and deciding is
   > quick once you understand the code. When you wrote the code yourself, understanding came with the work. Now that an
   > agent writes it, understanding is the slowest step left, and you can't delegate it.
   >
   > You can accept that and read everything. You can give up and merge code you don't understand. Or understanding has to
   > get faster.

   Planning is left out on purpose (it still needs a person, and it is not the bottleneck). No person is quoted: "coding is
   solved" with a name needs the exact quote and a link, which the owner may add *(builder's call)*.
2. **A legend explains the map** *(user decision: "there should be a section between 'The slow part' and 'Install'")*. The
   first place the page says in words what the product does, and where the name is explained. One sentence ("SourceLegend
   draws the code as a map and gives you the legend to read it. Ask about a pull request or about any part of a codebase."),
   then three cards side by side, each with a still image on top *(user decision: "there should be images")*:
   - **The map.** A diagram of the classes involved and how they relate; in a pull request, what was added, removed and
     changed is marked from the real diff. Image: the diagram of a change.
   - **The story.** A walk-through explains what happens, step by step, and the map follows; a follow-up makes the story
     grow. Image: a step of the walk-through.
   - **The decision.** Click any item to land on its code; comments and issues pin to that exact spot, so whoever reads the
     code next also sees what was decided about it *(user decision, 2026-12-03)*. Image: an issue thread on a
     method.
3. **The uses** *(user decision: "we dropped the idea that it is useful for PRs or general code understanding. We can put more
   there")*. Three uses, stacked, each with a wide clip, a heading, one sentence and four or five short points. The section's
   title is the mockup's "Explain a change, understand the code, review it", and the three uses' texts are the mockup's
   *(user decision, 2026-12-03: the mockup's Home, carried to the page; it replaced the builder's "From one pull request to
   the whole architecture" and the texts below)*.
   - **See what changed, and why.** Formerly "Every change has a legend." *(heading changed: user decision, 2026-12-03)*. No longer marked as the most used *(user decision, 2026-12-03)*. Now *(2026-12-03)*: "Ask about a branch or a pull request in
     plain words. You get a diagram of the change and a story that walks you through it.", with points that follow the `ask`
     clip. Before, the point was context *(user decision: "it explains the change in
     wider context of existing code")*: "See a pull request in the context of the code that was already there, whether an
     agent or a colleague wrote it." Points: the change drawn inside the existing code (the classes it touches and the ones it
     depends on); marks from the real diff; Before, Changes and After; a pasted review becomes pinned issues; the "fix it"
     list for the agent.
   - **Understand the code, down to the detail.** *(user decision, 2026-12-03)*: from the high level concepts, into a
     method's flow, down to the lines of code; the points follow the `concept` clip's screenplay. It replaced
     **See the architecture, not only the files.**, whose emphasis was architecture *(user decision)*: "Ask how a part of an
     existing codebase is built: which classes do the work, how they are connected and when each one runs." Points: classes
     and typed relations by when the code runs; Structure, Control flow, Data flow and Sequence views of a step; one part at a
     time; go to definition and find references; Claude never changes the folder.
   - **A central place for code review.** *(user decision, 2026-12-03: "Integrate your code review (attach a report, use
     your CR skill...) Show the issues directly in the diagram with context")*: bring in the review you have; each finding
     an issue pinned to its code and marked on the diagram; ask Claude in its thread; mark it "Fix it" for the agent. Its
     clip is the code-review screenplay (Polly #1579). It replaced **Keep the architecture from rotting.** *(user decision: "one idea we missed here is architectural rot because of agentic
     approach. Here you can review and discuss architecture")*: "Agents add code faster than anyone can watch the structure.
     Review and discuss the architecture of a change, not only its lines." Points: new classes and new connections stand out;
     the design is discussed in a thread on the exact class or connection, with Claude in it; "See and understand
     refactoring options quickly" *(the owner's wording)*; the decision becomes a "fix it" list or a follow-up ticket.
     The page does not say "implement it twice and compare" or that building first beats discussing first: the owner called
     both too strong, and the product has no compare view.
   - A link to Features closes the section.
4. **Free, local, your own Claude** *(user decision, 2026-11-22: "It is free, it runs locally, use local Claude Code. No
   additional subscription needed.")*. A band of three statements right above Install: it is free; it runs on the reader's
   machine, with no SourceLegend server reading their code; it uses the Claude Code they already have, so no additional
   subscription is needed. A link to *How it works* closes it. "Free" has to agree with the license, and "runs locally" with
   the promise text about what is sent; both are the owner's texts.
5. **Install and Register**, exactly as the install design's sketch has them. *What SourceLegend sends and stores* no longer
   follows them: it is the page `/privacy` *(user decision, 2026-11-27: "add a new section Privacy policy and move there
   paragraph"; the install design, *The privacy policy*)*.
6. **Contact** *(user decision, 2026-12-03)*: after Register, a heading and a few plain sentences that ask for feedback (what
   works, what doesn't, what the reader would want next) and for support when something doesn't work or is unclear, with a
   mailto link to the support address (`{{support}}`, Terraform's `support_email`, info@sourcelegend.ai in the example), the
   same address the footer gives *(builder's call: the address comes from the setting, not written into the page)*.
7. The footer line of the install design, whose first link is now *Privacy policy*.

Home therefore has four clips (the main one and one per use) and three still images. The first two use clips may be the same
recordings as clips 1 and 5; the third is a recording of its own, of a refactoring on the demo repository. Home has no
list of feature highlights; that is the Features page *(user decision)*.

A mockup of all the pages in the product's look (its colours, the IBM Plex fonts, the ink band as the header, the bookmark mark)
is at https://claude.ai/artifact/3iMnNHQyVPtxVbU8hRcBcR *(user decision: "make it in the SourceLegend look")*. It is private
to the owner. The pages follow it for structure and look; where it and this document differ in wording, this document wins.

### Features

*(User decision, 2026-11-25: "at this moment the features section in artifact is too fragmented. let's use this structure",
the structure being the *Features* part of [../ideas.md](../ideas.md); and 2026-11-26: "update the mockup to match this
description", after a first version that reordered and renamed it. It replaces the eleven teasers in five groups and the
eleven feature pages of 2026-11-22.)*

Features has two levels: a **summary** page with one teaser per feature, and one **article** per feature. There are five
features, in the owner's order and under the owner's titles. The summary page has the articles' left panel: Features marked as the
open page, then the five titles, each linking its teaser's section (`#sessions`, `#diffs`, `#how-it-works`, `#issues`,
`#mcp`) and marked while it is read *(user decision, 2026-12-02: "Features should have some minicontents at the beginning";
2026-12-03: the numbered row under the intro was the old navigation, so the panel took its place; the form is the builder's
call)*:

| # | Article | Page | Teaser |
|---|---|---|---|
| 1 | Sessions and the main chat | `feature-sessions` | clip 1 |
| 2 | Pull requests and git diffs | `feature-diffs` | clip 2 |
| 3 | How it works | `how-it-works` | the article's picture, no clip |
| 4 | Issues | `feature-issues` | clip 9 |
| 5 | MCP | `feature-mcp` | clip 12 |

- **The summary** (`features.html`): the teasers stacked, each a wide clip with its text beside it, alternating sides, never
  side by side *(user decision, 2026-11-22: "these are diagrams, they take space")*. A teaser is the article's title, one or
  two sentences, the article's sections as points, and a link to the article. It ends with the honest line: one person, on
  your machine, C# and TypeScript.
- The navigation keeps its *How it works* link, which goes to the same article *(builder's call)*.
- **An article** has a link back to the summary, the title, a lead sentence, its sections, and links to the previous and the
  next article. A section holds its text and, where there is one, a clip with a caption beside it. In the mockup the articles
  are placeholders: the sections are set, the text is to be written from `docs/features_summary.md` and `specs/decisions.md`
  and read by the owner.
- **Each article has a left panel** *(user decision, 2026-12-02: "all the subpages should have some contents outline - maybe
  do it like a left panel")*: the five features in order, the open one marked, with its own sections under it as links. The
  panel stays in view while the article scrolls and marks the section being read; it takes the place of the link back to the
  summary, which stays in the page for readers without the style sheet. On a narrow screen it is a row of the five features
  above the article, without the sections *(builder's call: the form and the narrow-screen layout)*.

The sections of each article are the owner's notes, one section per line of the notes and nothing added; the clip in each is
the builder's placing.

1. **Sessions and the main chat.**
   - *Organised into sessions.* The session is the main handle on a topic: it holds the question, its diagrams, its story,
     the chat and the comments and issues together, and it is the one thing the reader comes back to. The lead and the
     section's first paragraph say so *(user decision, 2026-12-03)*.
   - *1. Start a session by asking a question.* Clip 1. Links to the diff article, to Issues ("you can add a code review")
     and to MCP ("or you can start directly from claude").
     It ends with *The summary diagram, then the walk-through* *(user decision, 2026-12-03)*: the session opens on a summary
     diagram (the overview of the classes the question is about and the related classes they work with, not the whole
     codebase), with the walk-through's steps beside it; Home's `map` still shows it. Then how to go through the steps, only
     as the product records it built (`specs/diagram_features.md` §6; D36, D47, D54): a click on a step or the arrow keys, the
     next step's button at the end of a step, the step's classes and connections lit and the rest dimmed (or the view the step
     opens on), Escape back to the summary. A TODO in the page asks for the `ask` clip to be recorded again, perhaps as a
     still of a new session with the Explain… dialog open.
   - The teaser on Features has a point for that section, *See the overview first, then walk through different aspects of
     the topic* *(user decision, 2026-12-03)*.
   - *2. See the diagrams.* The main story is organised into steps; each step can have multiple diagrams. Then the owner's
     four: *Dig deeper* (clip 3), *Ask AI* (clip 11: a thread on an item; comments have no article of their own), *See the
     diffs in the diagrams* (clip 2, with a link to the diff article), *Go to the code* (clip 6).
   - *3. Ask follow-up questions.* Clip 4. The session is extended; "there can be multiple walkthroughs if needed" is the
     owner's line and is checked against the product before it is written.
2. **Pull requests and git diffs.** Opens with clip 2 (D32, D34). *Start a session: select a pull request, or prompt it*
   (D48's *PR…* and *Find*); *Git: select a branch or a pull request* (D48); *Configure branches and diffs* (the repositories
   dialog, D47); *Update on new changes* (to check against the product).
   On the teaser on Features, the first point reads *Select a branch or a pull request, or describe it vaguely and let
   SourceLegend find it* *(user decision, 2026-12-03)*; the article's section keeps its title.
3. **How it works** *(the owner's points, 2026-11-25, replacing the four sections of 2026-11-22)*: *The server*; *How it uses
   your local Claude* (it needs the reader's Claude subscription); *It runs Claude in your project*; *No extra setup* (Claude
   sees the project's `CLAUDE.md`, rules and all context details); *A local database stores the sessions*; *Git diff
   highlights the changes*; *A language server is optional* (not necessary, but if installed it helps with "Go to definition"
   and "See all references"). One picture: the browser, the server, Claude Code and the repository, all on the reader's
   machine. No clips.
   - Whatever it says about what leaves the machine repeats the promise text of the four places and adds nothing to it.
   - "Getting good answers" and "What it can't do yet" of the earlier proposal are dropped; how to use the product is the
     Sessions article.
4. **Issues.** *Start with a code review* (on the start-session page: built-in, a custom skill or a report, D48 items 13–24;
   clip 8); *Issues are displayed* (clip 9); *Ask AI follow-up questions* (clip 10); *Answer them*; *Decide the fix, let
   Claude make it* (`#decide-the-fix`, link to MCP; titled *Mark them for Claude to fix* until 2026-12-03).
   On the teaser on Features, the last point reads *Answer an issue, decide how to fix it and mark it to fix. Claude then
   fixes it for you.* *(user decision, 2026-12-03, for both)*.
5. **MCP.** *How to use it from Claude*; *Starting a session*; *Fixing issues*. Written from the product's design
   (`docs/superpowers/specs/2026-11-21-mcp-sessions-design.md`, D50): the plugin with its skills `start-session` and
   `work-issues`, installed by the installer's question or `sourcelegend plugin install`. *(User decision, 2026-11-26: "the MCP
   is implemented already and will be merged. use the specs": the article and its teaser are public like the others.)*
   On the teaser on Features, the text reads "SourceLegend sees only your code. Start a session from Claude Code and it brings
   what SourceLegend cannot see, such as the pull request's description or the ticket from your project management system,
   and later fixes the issues you decided on." The points read *Add SourceLegend's MCP to Claude Code*; *Ask
   `/sourcelegend-client:start-session` to start a session for you, right from Claude Code*; *Then
   `/sourcelegend-client:work-issues` gets the issues and fixes them* (the skills as they are invoked in Claude Code, in
   `<code>`). The article's sections keep their titles *(user decision, 2026-12-03)*.

**The articles' texts** are drafted in the mockup *(user decision, 2026-11-26: "Fill in the 'to write text'")*, from
`specs/decisions.md`; the pages take them from there, and the owner reads them. Facts the drafts rest on, which the owner's
notes do not say: a pull request is read from local git as a branch and its base, with no call to GitHub or Azure DevOps
(D48, D30); "multiple walkthroughs" are tabs in one session (D20); "update on new changes" is the warning line's *Update the
map…* (D31, D47), which an app-made worktree never shows (D48.4); TypeScript has no language server, so its navigation is
marked probable (D21, D29).

**Each clip has a screenplay** in the mockup *(user decision, 2026-11-26: "add contents to the clips as storyboards - what
are the scenes")*: the scenes as small bullet points inside the clip box, four or five a clip *(user decision, 2026-11-26, after a version with drawn scenes: "the screenplay can be pure textual")*. The scenes are the step
lists below; for clips 8 and 12 the mockup's screenplay is newer than the list and wins.

The clips keep their numbers. What each shows, step by step *(builder's proposal; the mockup shows the same steps inside each
clip's box)*. Waiting for Claude is cut out of a clip. Clips 5 and 7 have no place in the articles since 2026-11-26, because
the owner's notes have no line for them; they stay in the list as candidates.

| Clip | In article | Built in |
|---|---|---|
| 1. Ask in plain words, get a diagram of the change | Sessions | D19, D31, D48 |
| 2. Changes marked from the real diff; Before / Changes / After | Diffs, and Sessions | D32, D34 |
| 3. A walk-through, step by step, down to the code | Sessions | D26, D28, D36 |
| 4. Ask a follow-up and the story grows | Sessions | D3, D19 |
| 5. Ask about a concept in a codebase, with no change involved | none | D1, D15, D45 |
| 6. Click any item and land in its code and its diff | Sessions | D22 |
| 7. Navigate like an IDE: go to definition, find references | none | D29 |
| 8. Issues from a review, or raised by you | Issues | D23, D48 |
| 9. See what an issue is about: on the map and on a timeline | Issues | D23, D36 |
| 10. Discuss how to fix an issue, decide, copy the "fix it" list | Issues | D23 |
| 11. Ask Claude about an item, in a thread | Sessions | D23 |
| 12. Start a session from Claude Code and let it fix the issues | MCP | D50 |

1. You type "Explain the changes on this branch" and press Enter → The session shows what is compared: the branch and its base → The wait is cut. The diagram appears: the changed classes and the related classes they work with, in lanes *(user decision, 2026-12-03: the diagram shows the classes around a change too, not only those it touches)* → The story opens, step by step
2. The Changes view: added items green, removed ones struck through, changed methods marked "~". A class card shows "+2 −1 ~3" → The pointer rests on a changed method: its diff pops up → Switch to Before: the old structure → Switch to After: the new structure
3. A step is open: a short text, and the diagram shows the classes it talks about → Next step: the diagram follows → A later step opens a sequence diagram of the same call → You click into the sub-diagram and pick one of its calls → The editor opens at that call in the code *(user decision, 2026-11-22)*
4. You type "What happens if this fails?" in the chat → Claude answers, and two new steps appear in the story → You open a new step: the diagram shows the failure path → You roll back to the version before the question
5. A new session, no branch to compare. You type "How does [a concept of the demo repository] work?" → The wait is cut. A map of the classes involved appears → You go through the story of the concept, step by step
6. You click a changed method on the diagram → The editor opens at that method, as an inline diff → Switch to the side-by-side diff → Switch to the final code
7. The pointer rests on a call: its signature and documentation show → Go to definition: the editor jumps to the method → Find references: a list opens, you pick one → Back: you are where you started
8. You start a session on a pull request and add its code review → The review's findings become issues, each with a severity → You select a method on the diagram, click Raise issue and pick a severity → Your issue joins the ones from the review. Each is marked on the diagram
9. An issue from the review: a race between a running call and disposal → You open it: it sits on its method on the map, and the code shows it inline at its lines → The step's sequence diagram shows the race on a timeline: the two paths side by side → The issue is pinned to the moment they collide
10. In the issue's thread you ask Claude how it could be fixed → Claude answers with two options, each with file:line links → You write your decision in the thread and mark the issue "Fix it" → You click Copy "fix it": the task list for your agent appears
11. You select a method on the diagram and write a question → You click Ask Claude: dots pulse while it reads the code → The answer arrives in the thread, with the AI badge and a file:line link → You click the link: the code opens at that line, with the thread inline
12. In Claude Code you say "open this pull request in SourceLegend" → Claude gathers the ticket and the pull request's description and starts the session → You decide on the issues in SourceLegend → Back in Claude Code: it reads the "fix it" list, fixes, replies and resolves

- Clip 8 now starts with a review added on the start page, as the owner's notes have it ("start with CR (start session
  page)"). The kept demo session got its review pasted into the chat instead; which of the two the clip shows is settled when
  clip 8 is recorded, and nothing is recorded again for it unasked.
- Clip 9's example is a race condition on a timeline *(user decision, 2026-11-22)*; on Polly #1579 that is step 4's sequence
  and issue R3 (*The demo session on Polly #1579*).
- The three clips already recorded keep their place: `clip-ask` is the Sessions teaser, `clip-real-diff` the Diffs teaser,
  `clip-walk-through` sits inside the Sessions article.
- Page names are flat, as the page route requires. The install design puts every page file into the navigation; with the
  articles the navigation has to list only the chosen ones (*Features*, *How it works*, *Install*). That is one more change
  to the install design.
- An article may add stills beside its text; they come from `record`, like Home's.

## The clips

### The main clip

About 30 seconds, five beats of about six seconds *(builder's proposal; the owner moved on without objecting)*:

1. The prompt "Explain the changes on this branch" is typed.
2. The diagram is there, with added, removed and changed parts marked.
3. Two steps of the walk-through; the diagram follows.
4. A click on a changed method; its code and diff open.
5. An issue pinned to a line; its thread with Claude's answer opens.

The wait for Claude is cut. The page says under the clip that it is shortened and which repository it shows.

**As recorded** *(user decision, 2026-11-27, the owner's script and two follow-ups)*: the prompt typed, then the cut; step 1,
the bug on main as a sequence; step 2; step 6, the fix, first as its classes, then as its sequence (the "after" of step 1's,
what the branch adds marked); the right-click menu of the added `ExecuteCore (count +1)`, *Open code*, its code as the
Inline diff; a hover on another message with the code beside it, which follows; review comment R1 from the issues list, with
Claude's answer. Each frame zooms on what matters in it ("each time zoom in a way that the most important things are
visible"): the recorder shoots at twice the size and cuts out the area a step names (`capture/src/zoom.ts`, at most 2×).
12 frames, about 28 seconds, 0.7 MB (`capture/src/clips/main.ts`).

### The feature clips, as recorded, 2026-11-27

*(User decision, 2026-11-27: "generate the other videos according to the scenario steps described in the artifact", the
mockup's screenplays.)* Recorded from the stored Polly session in the dark theme, zoomed like the main clip, with no Claude
call; one file a clip in `capture/src/clips/`. Where a clip departs from its screenplay, the stored data decided *(builder's
call)*:

- **1, ask** (9 frames, 0.53 MB): as written. What is compared shows twice: the branch chip before the cut, the session's
  chip and "Diffing … merge-base" line after it.
- **2, real-diff** (6, 0.50 MB): no card shows "+2 −1 ~3"; the real ResiliencePipelineExtensions "−1 ~3" does. An extra last
  beat unticks *Keep removed as ghosts*, so After shows the new structure alone.
- **3, walk-through** (6, 0.46 MB): steps 3, 4 and 5 (the main clip has 1, 2 and 6). The session has no drawn sub-diagram
  (drawing one spends Claude time), so the click picks a call in step 5's sequence and *Open code* opens the editor there.
- **4, follow-up** (8, 0.62 MB): the question is the one really asked (the "before" step of issue #1578), not "What happens
  if this fails?"; its answer added one step, not two. Rollback calls no Claude; the clip shows it.
- **6, code** (6, 0.54 MB): GetStrategyInstance, whose diff has red and green lines, opened by the right-click *Show code* (a
  plain click only selects, unless the editor is open); inline, side by side, final; a last beat where the open editor
  follows another method clicked on the diagram.
- **8, review** (9, 0.54 MB): the start page's PR wizard with *I have a report* and the pull request's real review pasted,
  then the cut, then the issues with their severities, R3 and R2 opened at their lines. *I have a report*, not *Built-in
  review*: people wrote these findings. The stored session got the review in its chat instead; the result is the same three
  issues. Skipped: "the review runs beside the map", which only a review Claude runs can show.
- **9, issue** (7, 0.42 MB): R1, not R3. R3 lies in a test file that no diagram item touches, so the product shows it on no
  diagram; R1 sits on the disposal wait loop, where the running call and disposal meet. The class card carries no marker (the
  stored issues have no symbol key); the method's control flow and the sequence message "wait 1 s, check again" do.

Recorded 2026-12-03 after `npm run extra` spent the Claude time (the owner's word): 5 concept (a new session), 10 code-review
(named decide until 2026-12-03, owner's request; also Home's third use, in place of the refactoring clip that was never recorded)
and 11 ask-ai (a question to Claude in a thread). Code-review was zoomed again the same day *(user decision, 2026-12-03: "It is not clearly seen that it zooms
to an issue - 'the issue' is not visible. The issue summary is not visible.")*: the whole window, then closer on the loop and its
mark, then the issue opened over the loop at the full 2×, its head (Issue, Low, Active, *Fix it*), R1's title and the review's
list down to the reviewer's comment and the reply, held 4.6 s; *Fix it* is marked in the same frame (11 frames, about 28 s,
0.74 MB).

Clip 12 (MCP) happens in Claude Code's terminal, which the capture does not record: its Claude Code frames are drawn, a mocked-up
terminal like the article's still *mcp-start*, and its SourceLegend frames are recorded *(user decision, 2026-12-03: "can you
record it? it is claude code, but you can use a mocked up terminal right?")*. **12, mcp** (16 frames, about 45 s, 1.0 MB;
`capture/src/clips/mcp.ts`, the terminal in `capture/src/pictures/mcp-terminal.html`): you ask Claude Code to open PR 1579 in
SourceLegend; start-session gathers the pull request, its review threads and issue #1578 and calls create_session; the cut; the
stored session, where you reply on R2 ("Make it a long anyway") and mark it Fix it; work-issues reads the fix list, makes
`_pendingExecutions` a `long`, builds, replies on R2 and resolves it; SourceLegend shows R2 resolved with Claude Code's reply.
R2, not R1 *(builder's call)*: R1's `!= 0` is already `> 0` at the branch's head, so its fix has no edit
to show; R2's one-line change is exact at a0e7735 and builds (a real `dotnet build` of Polly.Core), though the pull request's
author had answered that no strategy has that many pending executions. What Claude Code does in SourceLegend goes through the
product's MCP endpoint for real (wait, fix_list, update_thread), on a copy of the home; create_session is drawn only, as the
stored session was started from the page.

Home's three still images *(user decision, 2026-12-02: "generate images for the three A legend explains the map boxes")*, one
frame each by `record` (`capture/src/clips/stills.ts`, `node src/record.ts map story decision`), as
`function/assets/still-<name>.png`:

- **map**: the Changes view, closer on what the branch touches: the new ExecutionTrackingComponent, the factory's added
  method, ResiliencePipelineExtensions' "−1 ~3" with ShouldSkip struck through.
- **story**: walk-through step 4, *Disposal waits for running executions*, open under steps 1–3 with its text, and beside it
  the part of the control flow it opens.
- **decision**: review issue R1 in the code of DisposeAsync: its severity, state and *Fix it*, the comment and Claude's answer.

### How a clip is shown

- A clip is an animated GIF of about ten screenshots, not a video *(user decision, 2026-11-22: "you don't need to record
  video. it can be just like 10 frames gif", "you can just take screenshots")*. Each frame holds for a second or two; the
  GIF loops. It is a plain `<img>`: no player, no embed, so no cookie and no change to the no-analytics promise. This settles
  the install design's open point about where videos are hosted.
- With `prefers-reduced-motion`, a `<picture>` source shows the clip's still (its last frame, a PNG) instead of the GIF,
  in plain HTML *(builder's call)*.
- A feature clip loads when it comes near the screen (`loading="lazy"`), so a page does not fetch all its clips at once
  *(builder's call)*.
- Only one clip moves at a time *(user decision, 2026-12-02: "the whole page is now overflashing … only one animating thing
  should be on the screen at the same time")*: of the clips at least half in view, `site.js` plays the one nearest the middle
  of the window and shows the still of every other. The rows of Home and of the features summary stand 112 px apart, so two
  clips seldom share the window. Without the script every clip plays.
- Under each of Home's clips, a link to its feature's article *(user decision, 2026-12-02: "add links to individual features
  at the bottom of each clip")*: the change → *Pull requests and git diffs*, the architecture → *Sessions and the main chat*,
  the third → *Issues* *(builder's call, the pairing)*.
- A click on a clip opens it at full size in the same page *(builder's call; the owner was told so with layout B)*.
- Files are served by `GET /assets/<file>` from `function/assets/`, with flat names that start with `clip-`
  (`clip-main.gif`, `clip-main.png`, `clip-diff-marks.gif`), because the route's names have no folders. Budget: the main clip
  at most 4 MB, a feature clip at most 2 MB, all clips together under 30 MB, inside the Function's package *(builder's call:
  the storage account is locked and private by design, so clips do not go there)*.
- One set of clips, in the product's dark theme *(user decision, 2026-11-27: "For all videos. Use the SW in dark mode.")*, inside a thin border so it sits well on the light and the dark page
  *(builder's call: two sets double the files and the recording, and a `<video>` cannot follow the page's theme without
  script)*. The frame follows the system's theme only and has no switch.

### How the clips are made

`capture/` in this repository, a package of its own, so the Function's list of six dependencies is untouched.

- **Two phases.**
  - `generate` starts the product on the demo repository with real Claude and makes the demo sessions: one for a change, one
    for a concept, and the comments, the pasted review and the follow-up the clips need. It spends Claude time, so it runs only
    on the owner's word, and it is the owner who runs it or says to.
  - `record` starts the product on the kept data with no working Claude, drives a browser through each clip's story, takes a
    screenshot at each step and writes each clip's GIF and still into `function/assets/`. It can run any number of times.
- **The kept data** is the product's own data folder for the demo (`SOURCELEGEND_HOME`). The product refuses a home inside a git
  work tree or below a `CLAUDE.md`, so it cannot live in this repository while in use. The working folder is one fixed path
  outside any repository (for example `~/.cache/sourcelegend-capture/`, holding `home/` and the demo clone `repo/`); it is
  fixed because the stored sessions hold absolute paths. `generate` packs `home/` into one archive in `capture/`, and
  `record` unpacks it when the working folder is missing. The archive holds only analysis of open-source code. It is committed
  if it is small enough for git (under about 20 MB); if not, the builder says so and the owner decides where it lives.
- **The kept data belongs to one version of the product.** The archive records the product's commit. If a later product
  cannot open it, `generate` has to run again, on the owner's word. So "one command re-makes every clip" holds while the
  product's stored format holds; a change of look alone does not break it.
- **The product is used, never changed.** It runs from `/workspace/codestory` on a port of its own (not 4320, not 4200), with
  `SOURCELEGEND_HOME`, `SOURCELEGEND_PORT` and `SOURCELEGEND_CODE_ROOT` pointing at the capture's folders. Nothing is written in
  `/workspace/codestory`. A story that cannot be recorded without a change to the product is reported, not worked around.
- **A clip's story is one file**: the steps (go here, click this, wait, type that) with a pause after each, so pace is set in
  one place. All clips share one window size and one zoom.
- **Nothing a clip shows needs Claude at record time.** `record` never sends anything that starts a run. Where a clip's point
  is an action that calls Claude (the first prompt, a follow-up, *Ask Claude* in a thread, a pasted review), the clip shows the
  text being typed, then cuts to the stored state that already holds the result; the clip is labelled as shortened. Whatever
  the product makes on request (a drawn flow, a filled summary, a session's name) is made during `generate`, by visiting each
  clip's path once. `record` runs the product with a stand-in for `claude` that fails loudly, so a missed spot stops the
  recording instead of spending Claude time.
- **The first piece of capture work is a trial** on one demo session: record the main clip's five beats and note which of the
  feature stories can be told from stored state. A story that cannot is reported to the owner before the rest is planned.
- **The demo repository** is open source, in C# or TypeScript, with a permissive licence, and has a real merged pull request of
  moderate size (roughly 5–15 changed files) that changes behaviour and is easy to explain. The builder proposes two or
  three candidates with the pull request for each; the owner picks, because the choice is public. The clone is pinned to a
  commit and lives in the working folder outside this repository; a script fetches it.
  - **Picked:** [Polly #1579](https://github.com/App-vNext/Polly/pull/1579), "Delay pipeline disposal when still in use"
    (C#, BSD-3-Clause), squash commit `a0e77356` on base `6999e7c9` *(user decision, 2026-11-24, replacing Polly #1511 of
    2026-11-22: "a bit tricky bugfix affecting multiple classes. Fixing ideally some race condition … Ideally if we have some
    CR issues for it")*. The race it fixes ([issue #1578](https://github.com/App-vNext/Polly/issues/1578)): a configuration
    reload disposes the old pipeline while a request still runs on it, and the request fails with `ObjectDisposedException`.
    The fix counts running executions in a new `ExecutionTrackingComponent` and delays disposal until none runs, at most
    30 seconds; 7 files, +260 −15. Its review left three real comments (`> 0` rather than `!= 0`; a `long` counter; a test that
    disposes while other threads run), kept word for word in `capture/src/review-1579.md` and pasted into the session's chat by
    `generate` (clip 8).
  - **Second demo:** [RabbitMQ .NET client #1971](https://github.com/rabbitmq/rabbitmq-dotnet-client/pull/1971), "Fix
    spurious RPC continuation timeouts under concurrent load" (C#, Apache-2.0 / MPL-2.0), merge commit `49a36bdd` over its
    first parent `47338e8f` *(user decision, 2026-11-25: Polly #1579 "has no data flow")*. The race
    ([issue #1964](https://github.com/rabbitmq/rabbitmq-dotnet-client/issues/1964)): an RPC times out, its reply still comes,
    and the channel hands that reply to the next, unrelated call ("Received unexpected command of type ExchangeDeleteOk!"),
    because only one timed-out RPC was remembered. The fix keeps a bounded queue of them, lets frames the broker sends on its
    own pass by, and starts the timeout only once the call holds the channel; 4 source files, +279 −41, and two test files.
    Its 16 review comments are kept in `capture/src/review-1971.md`. The PR's description says Claude Code investigated and
    wrote the fix under the maintainer's direction. Polly stays the default demo and the clips' source until the owner says
    otherwise; `CAPTURE_DEMO=rabbitmq` selects this one *(builder's call)*.
  - The first trial used Polly #1511, which added a feature and widened that race rather than fixing it; its data and clips
    are not kept.
- **Tools** *(user decision, 2026-11-22)*: Playwright drives the product with the installed Chrome; `gifenc` (a small GIF
  encoder) and `pngjs` (a PNG reader) make the GIFs. All three are development dependencies of `capture/` only, pinned
  exactly. No ffmpeg and no browser download is needed.

### The trial, 2026-11-22

One real session on Polly #1511 (about 4½ minutes of Claude), then clips 1, 2 and 3 recorded from it with no Claude call:
`clip-ask.gif` 0.27 MB, `clip-real-diff.gif` 0.60 MB, `clip-walk-through.gif` 0.56 MB, 1280×800, 6–7 frames, 13–15 s a
loop. The stored session replays every step and view with the failing stand-in. Found against the clip steps above:

- Clip 1: the chat that says what is compared is behind *Follow up*; the clip shows the branch selector ("Diff branch
  dispose-linked-resources against main") and the header chip instead. A session opens on its Overview, not on step 1.
- Clip 3: a sequence message's code line is not a link here (the exact C# layer is off in the capture); its code opens
  through the message's *Open code* in the side panel, one click more than written.
- Views of a step other than the stored ones are drawn on request (a *Draw* button); clips 1–3 need none of them.
- The look: the diagram's card text is too small to read at page scale (the shape reads); some icons are empty boxes because
  this machine lacks an emoji/symbol font; the frames show no pointer, so the capture draws one; collapsing the sidebar keeps
  the product's own name out of the frames; the clip that cuts the wait says so in a band drawn over the frame.


### The demo session on Polly #1579, 2026-11-24

One real session (about 5½ minutes of Claude), then the review pasted into its chat (21 seconds), then clips 1, 2 and 3
recorded again from it with no Claude call: `clip-ask.gif` 0.25 MB, `clip-real-diff.gif` 0.55 MB, `clip-walk-through.gif`
0.53 MB. The kept data is `capture/data/home.tar.gz` (2.8 MB), made with the product at `b0fba9b`.

- The map: "Delayed disposal", 6 steps, 12 classes. Step 4, *Registry disposal drains each pipeline*, has the sequence
  "Registry disposal with a call in flight": the race on a timeline. Clip 3 now goes there.
- The review became three issues, one per finding, each pinned to its lines: R1 low (Claude notes the merged code already does
  it), R2 low (still an `int`, as the author said), R3 high (the test added does not run calls while disposal starts, so new
  calls racing with disposal stay untested). R3 is the issue for clip 9.
- The product's C# outliner launcher (`tools/outline-cs/bin/Release/net10.0/outline-cs`) was missing after a rebuild of
  `/workspace/codestory` that morning, and without it no C# file is compared: no change marks. The capture runs the outliner's
  `.dll` instead (`SOURCELEGEND_CS_OUTLINE_BIN`), which the product supports.
- No data flow is drawn yet: a step's other views are drawn on request (*Draw*), which spends Claude time. A clip that shows
  one needs it drawn in `generate` first.

## The name

- The product is **SourceLegend** *(user decision, 2026-11-22: "the probably best product name for now")*, at the domain
  **sourcelegend.ai** *(user decision, 2026-11-26)*, for three reasons the owner gave: a legend explains the map, a legend is a
  story, and it sounds like legendary. The first is used in the motto; the other two may appear once in the longer text, not
  more.
- Code Story was its working name, and every occurrence of it is renamed, the text about what is sent and stored included
  *(user decision, 2026-11-26)*.
- The pages write the name out, as the install pages do, since the rename of 2026-11-26 was one search *(builder's call,
  replacing "one value the Function fills in")*.
- **The product's own names followed later** *(user decision, 2026-11-26: the product had unmerged branches)*. Until then the
  site kept the `codestory` command, `CODESTORY_*` settings and `codestory-<version>.tar.gz`, and Home carried the sentence
  "SourceLegend installs as the `codestory` command". The product was renamed on 2026-11-27 (its D56); the site now says
  `sourcelegend` everywhere and the sentence is gone *(user decision, 2026-12-02)*.
- **The domain is not wired yet.** The site's address is still the Function app's own, `https://<prefix>-site.azurewebsites.net`
  (the install design, *The page*). Pointing sourcelegend.ai at it, and the support and sender addresses on it, are open below.

## What changes in the install design

1. Home's first screen is the presentation; Install and Register move below it and are otherwise unchanged. The frame's
   navigation gains *Features*, *How it works* and *Install*.
2. Its open point "where videos are hosted" is settled: on the site itself.
3. The assets route of its plan (Task 2) serves `css`, `js`, `svg`, `png`, `webp` and `ico`, whole files only. For clips it
   also has to serve `gif`. With GIFs instead of videos, it needs no `Range` requests.

## Order of work

1. The install side is built first, by its own plan; the presentation needs its frame, its `/assets` route and its page route
   as real code, so the presentation's plan starts once that plan's Tasks 1 and 2 are done.
2. The pages with their texts and with placeholders where clips go, and the assets route's `gif` and `woff2`. **Built**
   (2026-11-27, on `build`). A page names its media by a marker, `<!-- clip: <name> | <alt> -->` or
   `<!-- still: <name> | <alt> -->`; a marker shows its clip or still once the file exists in `function/assets/`, and a
   "Clip to come" or "Image to come" box until then.
3. `capture/`: the demo repository picked, `generate` run once, then the main clip, then the feature clips.

Steps 2 and 3 do not depend on each other; the capture's trial can start before the install side exists.

## Left to the builder

- The look of the pages within the page rules and the mockup: spacing, the dark theme (the mockup shows the light one; the
  product's own dark colours are the source), how the last of the four lines stands out. The fonts are served from the site's
  own assets, not from a font service, which would be a third-party request.
- The exact wording of feature texts and of the longer argument, within what is written here.
- Video formats and encoding settings, the window size, the pace, how posters are made.
- The file names and the shape of a clip's story file.
- Tests: what the page route already tests covers the new body. The budget check lives in `function/test/pages.test.ts`:
  every recorded clip is within its budget and has its still, and the *missing* test lists the media still to be recorded.
  `npm --prefix capture run pages` checks the pages' layout in a real browser.

## Open, for the owner

1. The motto (two candidates above) and the title of the uses section.
   Anything about using the product well that the product's documents do not say; the articles' texts are read by the owner.
2. The name is settled (SourceLegend, sourcelegend.ai, 2026-11-26). Still open: the product's own rename (its command, settings
   and file names) and pointing sourcelegend.ai at the site.
3. Settled on 2026-11-22: the demo pull request (Polly #1511, replaced by #1579 on 2026-11-24), the dependencies of `capture/`, the word to run `generate`
   once for the trial, and its clips (1, 2 and 3).
