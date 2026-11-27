# The presentation: the pages' texts

Copied on 2026-11-27 from the approved mockup (https://claude.ai/artifact/3iMnNHQyVPtxVbU8hRcBcR, version 32), which is private to the owner, so that the plan's implementer has the wording. Used by [2026-11-27-presentation.md](2026-11-27-presentation.md). Where a text here and the design differ, the design wins. Links name the mockup's files; the plan maps them to the site's addresses. `Clip N · screenplay` and the bullet points right after it are the content of a clip's box, not page text.

# Page `home.html`

## Agents write the code.You read the legend.

Agents write, test and review code fast.

People are there to make the decisions.

To decide, you need to understand.

Understanding is now the bottleneck.

Main clip, about 30 seconds

A prompt, then the diagram with the changes marked, two steps of the walk-through, the code of a changed method, and an issue with Claude's answer.

Shortened. Recorded on [OPEN-SOURCE REPOSITORY]. [See all features](Features.dc.html)

### The slow part

Agents changed how software gets made. Most of what used to be slow is now fast:

- **Writing code.** An agent implements in minutes what took days.

- **Testing.** An agent writes the tests first and keeps them passing.

- **Reviewing.** An agent reads every line and lists what it finds.

One thing did not get faster: **understanding.**

Someone still decides what gets merged, which finding matters and what to build next. That is you, and deciding is quick once you understand the code. When you wrote the code yourself, understanding came with the work. Now that an agent writes it, understanding is the slowest step left, and you can't delegate it.

You can accept that and read everything. You can give up and merge code you don't understand. Or understanding has to get faster.

### A legend explains the map

SourceLegend draws the code as a map and gives you the legend to read it. Ask about a pull request or about any part of a codebase.

Image: the diagram of a change

1

#### The map

A diagram of the classes involved and how they relate. In a pull request, what was added, removed and changed is marked from the real diff.

Image: a step of the walk-through

2

#### The story

A walk-through explains what happens, step by step, and the map follows. Ask a follow-up and the story grows.

Image: an issue thread on a method

3

#### The decision

Every item leads to its code. Comments and issues stay pinned to it, so what you decide is written where it applies.

### From one pull request to the whole architecture

Clip: a pull request explained

Most used

#### Every change has a legend.

See a pull request in the context of the code that was already there, whether an agent or a colleague wrote it.

- The change drawn inside the existing code: the classes it touches and the ones it depends on

- Added, removed and changed code marked from the real diff

- Before, Changes and After views of the same diagram

- Paste a review and its findings become issues pinned to the code

- Copy a "fix it" list and hand it back to your agent

Clip: the architecture of one part of a codebase explained

#### See the architecture, not only the files.

Ask how a part of an existing codebase is built: which classes do the work, how they are connected and when each one runs.

- Classes and their typed relations, arranged by when the code runs

- Structure, control flow, data flow and sequence views of a step

- One part at a time, in the detail your question asks for

- Go to definition and find references, as in an IDE

- Claude reads the folder and never changes it

Clip: a refactoring option reviewed and discussed on its diagram

#### Keep the architecture from rotting.

Agents add code faster than anyone can watch the structure. Review and discuss the architecture of a change, not only its lines.

- New classes and new connections stand out on the diagram

- Discuss the design in a thread on the exact class or connection, with Claude in it

- See and understand refactoring options quickly

- Turn what you decide into a "fix it" list or a follow-up ticket

[See all features](Features.dc.html)

### Free, on your machine, with your own Claude

No new subscription. SourceLegend works with the Claude Code you already have.

#### It is free

SourceLegend costs nothing to install and nothing to use.

#### It runs locally

It runs on your machine, next to your repository. There is no SourceLegend server that reads your code.

#### It uses your Claude Code

The answers come from the Claude Code installed on your machine, with the subscription you already pay for. Nothing extra is needed.

[How it works](HowItWorks.dc.html)

### Install

`curl -fsSL https://[SITE ADDRESS]/install.sh | sh` Copy

Needs Linux, macOS or WSL, git and Claude Code. SourceLegend installs as `codestory`.

#### Register (optional): support, and new versions first

Subscribe to news about new versions. We won't spam you, don't worry.

Sign in with GitHub Sign in with Google Sign in with Microsoft

or email Send me the link

[What Code Story sends and stores](#install) [License](#install) [SUPPORT ADDRESS]

# Page `features.html`

## Features

Five features. Each has a short clip here and an article of its own.

Clip 1 · storyboard

- You type "Explain the changes on this branch" and press Start.

- The session shows what it compares: the branch and its base.

- The wait is cut. The diagram appears: only the classes the change touches, in lanes.

- The story opens beside it, step by step.

### Sessions and the main chat

Ask a question and a session starts. The answer is a story in steps, and every step has its diagrams.

- Start a session by asking a question

- See the diagrams: dig deeper, ask AI, go to the code

- Ask follow-up questions

[Read the article](Feature-sessions.dc.html)

Clip 2 · storyboard

- The Changes view: added green, removed struck through, changed marked "~". A card shows "+2 −1 ~3".

- The pointer rests on a changed method: its diff pops up.

- Switch to Before: the old structure.

- Switch to After: the new structure.

### Pull requests and git diffs

Start a session on a pull request or a branch, and the diagrams show what changed.

- Select a pull request, or prompt it

- Select a branch

- Configure branches and diffs

- Update on new changes

[Read the article](Feature-diffs.dc.html)

Picture: your browser, the SourceLegend server, Claude Code and your repository, all on your machine.

### How it works

A small server on your machine that runs your own Claude Code inside your project.

- Uses your local Claude; it needs your subscription

- Sees your CLAUDE.md, rules and context: no extra setup

- Sessions in a local database, changes from git diff

- A language server is optional

[Read the article](HowItWorks.dc.html)

Clip 9 · storyboard

- An issue from the review: a race between a running call and disposal.

- It sits on its method on the map, and the code shows it inline at its lines.

- The step's sequence diagram shows the race: the two paths side by side.

- The issue is pinned to the moment they collide.

### Issues

Start with a code review. Its findings are shown as issues on the diagrams, where you can see what each is about.

- Start with a code review

- Ask AI follow-up questions, and answer them

- Mark them for Claude to fix

[Read the article](Feature-issues.dc.html)

Clip 12 · storyboard

- In Claude Code, on your branch, you run the start-session skill.

- Claude gathers the pull request and its ticket, starts the session and gives you its link.

- In SourceLegend you read the story, decide on the issues and mark them "Fix it".

- Back in Claude Code, the work-issues skill reads the fix list and fixes each one.

- Each thread gets Claude Code's reply and is resolved.

### MCP

Start a session from Claude Code, with the ticket and the pull request as context, and let it fix the issues you decided on.

- How to use it from Claude

- Starting a session

- Fixing issues

[Read the article](Feature-mcp.dc.html)

Today SourceLegend is for one person, on your own machine, with your Claude Code subscription. It reads C# and TypeScript.

# Page `feature-sessions.html`

[All features](Features.dc.html)

## Sessions and the main chat

Everything happens in a session: one question, its story in diagrams, and the chat about it.

Draft text, written from the product's records. Each clip box lists the scenes of its clip.

### Organised into sessions

Every question you start with becomes a session. The sidebar lists your sessions by day, each under a short name that SourceLegend takes from your prompt.

A session keeps everything that belongs to its question: the prompt, the diagrams and their steps, the chat with every version of the story, the comments and issues, and which branch of each repository it reads. Come back a week later and it is as you left it.

- Rename a session with a right-click or F2. Delete asks first, and removes the session with all its data.

- A yellow dot on a session means Claude is working on it. You can leave it and read another one meanwhile.

- When you work in more than one project folder, each session shows which folder it belongs to. A session keeps its folder for life.

- What Claude learned about a class or a method is shared between sessions, so a second question about the same code starts faster.

### 1. Start a session by asking a question

Clip 1 · screenplay

- You type "Explain the changes on this branch" and press Start.

- The session shows what it compares: the branch and its base.

- The wait is cut. The diagram appears: only the classes the change touches, in lanes.

- The story opens beside it, step by step.

Type what you want explained and press Start. Claude reads the code and answers with a diagram of the classes involved and a story that walks you through them.

- Ask about a change ("Explain the changes on this branch") or about code that is already there ("How does retry work?").

- Explain… helps you write the prompt: it asks what you want explained and what to focus on (data flow, error handling, your own words), and writes the prompt into the box.

- The diagram shows only the classes your question is about, not the whole codebase. All Classes is one tab away.

- If Claude cannot do what the prompt asks, no session is wasted: your next message simply is the first prompt again.

- To ask about a pull request or a branch, pick it first: [Pull requests and git diffs](Feature-diffs.dc.html).

- You can add a code review to the session: [Issues](Feature-issues.dc.html).

- Or start directly from Claude Code, which brings the ticket and the pull request's description along: [installing MCP](Feature-mcp.dc.html).

### 2. See the diagrams

The main story is organised into numbered steps. Each step has a short text and lights up the classes and connections it talks about; the arrow keys move from step to step. A step can have multiple diagrams:

- **Structure**: the classes, their members and the typed connections between them.

- **Control flow**: what a method does, block by block, with its callers above and its result below.

- **Data flow**: where the data comes from and goes, as a graph, as pipeline stages or as the lineage of single fields.

- **Sequence**: who calls whom, in order.

- And views Claude writes when a picture of another kind explains it better: a worked example, a state diagram, a timeline.

Claude picks the diagram a step opens on. The others are greyed until you ask for them with Draw…. "Only this step" hides every class the step does not involve. From any step you can:

Clip 3 · screenplay

- A step is open: a short text, and the diagram shows the classes it talks about.

- Next step: the diagram follows.

- A later step opens a sequence diagram of the same call.

- You click into the sub-diagram and pick one of its calls.

- The editor opens at that call in the code.

#### Dig deeper

Any block of a flow opens into a sub-diagram of its own, and a call opens the flow of the method it calls. A breadcrumb with Back takes you out again.

- The important sub-diagrams are drawn with the story; the rest are drawn when you click.

- A connection between two classes shows where the call is (file and line), the signature of what is called, and one sentence on why it is there.

- Explain in depth on a connection tells you what the call does in its caller's context and what data goes in and out. The answer is kept, so the next look costs nothing.

- A class card opens to show every member, each with the calls it makes and the callers it has. That part comes from the code itself, without an AI run.

Clip 11 · screenplay

- You select a method on the diagram.

- You write a question and click Ask AI: dots pulse while Claude reads the code.

- The answer arrives in the thread, with the AI badge and a file:line link.

- You click the link: the code opens at that line, with the thread inline.

#### Ask AI

Right-click a class, a method, a connection, a step or a few lines of code and choose Ask AI. Claude answers in a thread that stays on that item.

- The answer links to the exact file and line it talks about, and back into the diagram.

- Claude answers only when you ask. While it reads the code, dots pulse on the item; a mark stays until you have opened the answer.

- What Claude wrote carries an AI badge and cannot be edited by people, so you always know whose words you read.

- You can also just write a comment for yourself, reply in a thread, and ask Claude to respond later, with the whole thread as its context.

Clip 2 · screenplay

- The Changes view: added green, removed struck through, changed marked "~". A card shows "+2 −1 ~3".

- The pointer rests on a changed method: its diff pops up.

- Switch to Before: the old structure.

- Switch to After: the new structure.

#### See the diffs in the diagrams

When the session is about a change, the diagrams mark what was added, removed and changed, and you can switch between before and after.

- More in [Pull requests and git diffs](Feature-diffs.dc.html).

Clip 6 · screenplay

- You click a changed method on the diagram.

- The editor opens at that method, as an inline diff.

- Switch to the side-by-side diff.

- Switch to the final code.

#### Go to the code

Show code opens a read-only editor at whatever you select: the final code, an inline diff or a side-by-side diff.

- While the editor is open, a click on any class, method, connection or link moves it there. Dock it left, right or at the bottom, or let it float.

- Move as in an IDE: hover for the signature and the documentation, F12 or Ctrl+click to go to the definition, Shift+F12 to find references, and Back.

- Where a method has no documentation, hovering shows Claude's summary of it, marked AI.

- Comments and issues are shown inline, above the lines they are about.

### 3. Ask follow-up questions

Clip 4 · screenplay

- You click Follow up and type "What happens if this fails?"

- Claude answers, and two new steps appear in the story.

- You open a new step: the diagram shows the failure path.

- You roll back to the version before the question.

#### The session is extended

Follow up opens the chat. Claude either just answers, or changes the story: it adds, rewrites, reorders or removes steps.

- There can be multiple walk-throughs: when your question is about something else in the same code, Claude starts a second one. The walk-throughs of a session are tabs above the diagram and share one map of classes.

- Every change is a version. Roll back to here returns to any earlier one and drops what came after.

- Edit a message to ask it again in other words. Edit prompt regenerates the whole map from a changed first question; your comments and issues survive.

- The chat is the only thing that changes the story, so the chat is also its history: you can always see which question led to which step.

[Next: Pull requests and git diffs](Feature-diffs.dc.html)

# Page `feature-diffs.html`

[All features](Features.dc.html)

## Pull requests and git diffs

Start a session on a pull request or a branch, and the diagrams show what changed.

Draft text, written from the product's records. Each clip box lists the scenes of its clip.

Clip 2 · screenplay

- The Changes view: added green, removed struck through, changed marked "~". A card shows "+2 −1 ~3".

- The pointer rests on a changed method: its diff pops up.

- Switch to Before: the old structure.

- Switch to After: the new structure.

Changes are marked by comparing the code, not guessed by Claude. A switch shows the structure Before, the Changes, and After.

- Added classes and methods are green, removed ones red and struck through, methods with a changed body carry a "~". A class card sums it up: "+2 −1 ~3".

- Removed items stay visible as ghosts in the Changes view, so you see what the change took away. You can switch that off.

- Resting the pointer on a changed method shows its old code above its new code, straight from git.

- Connections can be added or removed too. Claude proposes them, and only those the diff confirms are shown.

- Changed files in a language SourceLegend does not read are not ignored silently: a note says how many were not compared.

### Start a session: select a pull request, or prompt it

On the start page, PR… asks three short questions and then writes the prompt for you:

- Which branch is the pull request, and what is it merged into?

- Should Claude review the code first? ([Issues](Feature-issues.dc.html))

- What should the explanation focus on? Tick the usual ones or write your own, as long as you like.

You can also just describe it. Find takes a rough description ("the retry fix from last week") and Claude looks for the matching branch among the ones your repository has. If nothing matches, the closest names are offered.

SourceLegend reads the pull request from git on your machine: a pull request is its branch and the branch it merges into. It does not talk to GitHub or Azure DevOps. The pull request's description and its ticket come along when you start from Claude Code: [MCP](Feature-mcp.dc.html).

### Git: select a branch or a pull request

Select branch and diff lists, per repository, the local branches and the remote ones you already fetched; SourceLegend never fetches by itself. For each repository you pick the branch the session reads and what it is diffed against.

- Each branch says where it is: checked out, in a worktree, or in no folder.

- A branch in no folder can be checked out into a separate worktree for you, after you agree. Your own checkout is left alone. Or check it out yourself and press Recheck.

- Picking a branch fills in its usual base (the repository's default branch), which you can change. A branch is never diffed against itself.

- The diff is the one a pull request shows: from the point where the branch left its base to your working folder. Uncommitted edits and new files are included.

- A change that spans several repositories is one session: each repository has its own branch and base.

### Configure branches and diffs

The repositories button of a session opens one dialog with every repository the session touches: the folder and branch it reads, its status, and its diff base.

- Click the base to change it, or remove it to see the code with no diff. Each change is saved at once.

- With no base chosen, SourceLegend proposes one when the session starts. A base you set is never replaced.

- Only the repositories the story involves are shown; the rest are folded away.

- If a folder is gone or was switched to another branch, the dialog says so and offers Check out again….

### Update on new changes

A session is pinned to the commits it was made from. When the branch moves on, by new commits or a rebase, the session shows a warning line with Update the map….

- Update the map… puts a ready question into the chat, which you can edit: analyse the changes from the old commit to the new one and update the session.

- Claude gets that diff, revises the story, and the session moves to the new commits.

- Like every chat turn, the update is a version and can be rolled back; the session then reads the old commits again.

- Until you update, the code view shows the current files and keeps the warning.

- One limit today: a worktree that SourceLegend checked out for you does not notice new commits.

[Previous: Sessions and the main chat](Feature-sessions.dc.html)[Next: How it works](HowItWorks.dc.html)

# Page `how-it-works.html`

[All features](Features.dc.html)

## How it works

A small server on your machine that runs your own Claude Code inside your project.

Draft text, written from the product's records. Each clip box lists the scenes of its clip.

Picture: your browser, the SourceLegend server, Claude Code and your repository, all on your machine.

### The server

SourceLegend is a small server that runs on your computer; you use it in your browser. There is no SourceLegend service in the cloud that your code passes through.

- It listens only on your own machine (127.0.0.1, port 4320) and answers nobody else on the network.

- It is started and stopped with the `codestory` command.

- Today it is for one person: there are no accounts and no shared sessions.

### How it uses your local Claude

SourceLegend does not have an AI of its own. It starts the Claude Code you already have installed and logged in, the same way you would in a terminal.

- It needs your Claude subscription, and no additional one.

- What it uses counts against your own plan. The app shows what each session used and where you stand in the plan's current window.

- Hovering, opening a class, navigating the code and switching Before and After spend nothing: only questions run Claude.

### It runs Claude in your project

Every question is a Claude Code run over your repositories, with a short list of what it may do.

- Allowed: read files, search them, and look at git history.

- Not allowed: edit or write files, fetch from the web, start other agents.

- The one exception is a code review you ask for. It runs with your own Claude setup, exactly as if you had typed it in that folder, so it can do whatever your setup lets it do.

### No extra setup

Because it is your Claude Code in your project, it sees what Claude always sees there: the project's CLAUDE.md, its rules and all its context details.

- Nothing to index up front and no connection to configure.

- No second description of your codebase to keep up to date: improve your CLAUDE.md and SourceLegend's answers improve with it.

- Add a project by picking its folder on the start page.

### A local database stores the sessions

Sessions, diagrams, chats, comments and issues are stored in one local database file in SourceLegend's folder in your home directory.

- Delete a session and its data is gone; remove the folder and everything is.

- The same folder holds the settings, the logs and any worktrees SourceLegend checked out for you.

### Git diff highlights the changes

What changed is taken from git, not from the AI. SourceLegend compares the code where your branch left its base with the code in your folder, and marks added, removed and changed classes and methods from that.

- It only reads from git, and never fetches.

- The single thing it ever adds is a separate worktree for a branch that is checked out nowhere, and only after you agree.

### A language server is optional

It is not necessary. Without one, SourceLegend still finds classes, methods and calls from the code, and marks the answers it is not sure about as probable.

- If a language server is installed, it helps with "Go to definition" and "See all references", which then are exact, and with the lists of calls and callers.

- For C# that is the Roslyn language server, which needs the .NET SDK. Settings helps you install it.

- TypeScript has no language server yet; its navigation is always the probable kind.

- SourceLegend reads C# and TypeScript today.

[Previous: Pull requests and git diffs](Feature-diffs.dc.html)[Next: Issues](Feature-issues.dc.html)

# Page `feature-issues.html`

[All features](Features.dc.html)

## Issues

Review findings, shown where they are in the code, so you can decide how each gets fixed.

Draft text, written from the product's records. Each clip box lists the scenes of its clip.

### Start with a code review

Clip 8 · screenplay

- Starting a session on a pull request, you are asked: should Claude review the code first?

- The review travels with the prompt. You press Start.

- The map is ready first. The review runs beside it.

- The review's findings become issues, each with a severity, each pinned to its code.

On the start-session page, PR… asks: should Claude review the code first? The review runs beside the session and never holds it up: you read the story while it works.

- **Built-in review**: Claude Code's own code review of the branch.

- **Custom skill…**: your own review command, the one your team already uses.

- **I have a report**: paste it, upload it, or give the path of the file. This is how findings of other review tools get in.

- When the review finishes, each finding becomes an issue: with the review's severity, pinned at the place the finding names, its text word for word.

- A review can be stopped and tried again. Pasting an updated review into the chat updates the issues; it does not double them.

### Issues are displayed

Clip 9 · screenplay

- An issue from the review: a race between a running call and disposal.

- It sits on its method on the map, and the code shows it inline at its lines.

- The step's sequence diagram shows the race: the two paths side by side.

- The issue is pinned to the moment they collide.

An issue sits on what it is about: a class, a method, a connection, a step or a range of lines. So you see it on the map, in its context, and not as a line in a list.

- Three severities: high, medium, low. A diagram item carries a marker with its highest open severity.

- Each step of the story lists the issues on the things it shows. The top bar counts them, and a filter shows only the items with issues.

- In the code, an issue is shown inline above its lines.

- Flow and sequence diagrams mark the blocks whose code has an open issue. A finding like a race condition is easiest to understand there: the two paths run side by side, and the issue sits where they collide.

- Raise an issue yourself anywhere, with Raise issue, or turn a comment into one.

### Ask AI follow-up questions

Clip 10 · screenplay

- In the issue's thread you ask Claude how it could be fixed.

- Claude answers with the options, each with links into the code.

- You write your decision in the thread and mark the issue "Fix it".

- You click Copy "fix it": the task list for your agent, highest severity first.

A line of review text rarely tells you what the issue is really about, or how it should be fixed. Ask in the issue's thread.

- Is this real? What are the options? What would each one touch?

- Claude reads the code again, with the whole thread as context, and answers with links to the lines it means.

- In the main chat you can also ask across issues ("which of these are the same problem?"). Claude may change an issue's severity or state there, always with a reply that says why.

### Answer them

Then decide, and write it down in the thread: which option, or why not.

- Set the issue's state: Active, Pending, Resolved, Won't fix or Closed.

- Change its severity if the review got it wrong.

- Your answer stays with the issue, so whoever fixes it, a person or an agent, sees the decision and not only the finding.

### Mark them for Claude to fix

Mark an issue, or any thread, with Fix it. Only you set that mark, never Claude.

- Copy "fix it" gives the marked ones as one text, highest severity first: each with its place in the code, the quoted lines and the whole discussion. Paste it into your agent.

- Or let Claude Code fetch the list itself, fix, reply and resolve: [MCP](Feature-mcp.dc.html).

- Closing an issue takes the mark off again.

[Previous: How it works](HowItWorks.dc.html)[Next: MCP](Feature-mcp.dc.html)

# Page `feature-mcp.html`

[All features](Features.dc.html)

## MCP

Use SourceLegend from the Claude Code session that works on your change.

Draft text, written from the product's records. Each clip box lists the scenes of its clip.

Clip 12 · screenplay

- In Claude Code, on your branch, you run the start-session skill.

- Claude gathers the pull request and its ticket, starts the session and gives you its link.

- In SourceLegend you read the story, decide on the issues and mark them "Fix it".

- Back in Claude Code, the work-issues skill reads the fix list and fixes each one.

- Each thread gets Claude Code's reply and is resolved.

The Claude Code session that works on your pull request knows things SourceLegend cannot fetch: the ticket, the pull request's description and its review threads. Over MCP it starts the SourceLegend session with that context, and later picks up what you decided there.

### How to use it from Claude

SourceLegend comes with a plugin for Claude Code. It connects Claude Code to the SourceLegend server on your machine, and to nothing else, and adds two skills: start-session and work-issues.

- The installer asks whether to add the plugin. Later, `codestory plugin install` adds it and `codestory plugin remove` takes it out.

- The connection is local only and protected by a token that the server makes on its first start.

- Besides the skills, Claude Code gets SourceLegend's tools: start a session, ask a follow-up question, use Ask AI on an item, comment, raise an issue, change an issue's state, and read all of it.

- It cannot delete a session, roll back, edit the prompt or check out branches. Those stay yours.

### Starting a session

Run start-session in Claude Code, on the branch you are working on. Claude gathers the context, starts the session and gives you the link.

- It gathers the pull request (description, threads, source and target branch) and the ticket the branch or the pull request names (description, acceptance criteria, comments), and trims them.

- The session reads your branch, diffed against the pull request's target. It can start with a code review too.

- The gathered texts are shown as chips under the session's prompt, and the session says "Started by Claude Code".

- Claude checks each change against the stated intent: where the code disagrees with the ticket, the story says so.

- What to gather is a small file you can edit, per project (`.claude/codestory-sources.md`) or for all your projects, where you name your own tools for the ticket system and the code host.

- More context can be added to a running session later; it is used from the next question on.

### Fixing issues

Read the story in SourceLegend, decide on the issues and mark them Fix it. Then run work-issues in Claude Code.

- It waits until the session is ready and reads the fix list: the open issues and the threads you marked, each with its place in the code, the quoted lines and the discussion.

- It fixes them in your checkout, replies on each thread with what it did, and resolves it.

- Its replies are signed Claude Code, so you can tell them from your own comments and from SourceLegend's answers.

- Claude Code learns what you wrote when it asks; nothing is pushed to it.

[Previous: Issues](Feature-issues.dc.html)
