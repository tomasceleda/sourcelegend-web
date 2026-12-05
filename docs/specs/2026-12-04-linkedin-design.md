# LinkedIn posts: the strategy, the facts and the post generator

Design, 2026-12-04. A repeatable way to write the owner's LinkedIn posts about SourceLegend: the owner jots raw notes, Claude
turns them into a post that stays consistent with what earlier posts and the product say.

Each decision says where it came from: *(user decision, 2026-12-04)* or *(builder's call)*.

Revised 2026-12-05 from drafting the first post by hand with the owner, before anything was built: what that session showed is
marked *(from the first post)*.

## Intent

The posts serve two goals, and each post is written for one of them *(user decision: "people will know me and people will try
source legend. I need both. I'll be posting different posts to handle both")*:

1. **People know the owner.** Posts about what the owner sees and thinks: summits, conversations, opinions on agentic coding and
   on understanding code. SourceLegend appears in a line at most.
2. **People try SourceLegend.** Posts about a problem the product solves, with a clip of the real product and the install link.

Between the two stands a third kind, the **bridge** *(from the first post)*: something the owner lived through, the problem it
shows, the owner's own struggle with that problem, and SourceLegend as what they built for it. The first post is one: the owner
is at the AI Coding Summit Berlin (GitNation, from 2026-12-04) and hears the same problem again and again. Its key line is
*understanding is the bottleneck* *(user decision, 2026-12-04: "the key thing is 'understanding is the bottleneck'")*. Its
drafts gave the product a paragraph, not a line, and the owner asked for more of it *(user decision, 2026-12-04: "add there info
that I really struggled with the problem. So I created my hobby project for it... and it is free")*.

The site's argument is the backbone of both kinds (from the presentation design, *Intent*): agents made writing, testing and
reviewing code fast; people are there to decide; to decide they need to understand; understanding is now the bottleneck. As on
the site, a post states this as a problem of the trade, not as "you need this product".

## Goals, non-goals, anti-goals

- **Goals.**
  - The owner types raw notes, gets a finished post in their voice, ready to paste into LinkedIn *(user decision: "I jot raw
    notes, you turn them into a post")*.
  - One document of facts keeps posts consistent with each other and with the product *(user decision: "there should be a
    document with facts to keep some consistency")*.
  - It works again and again, not for one post *(user decision: "I need a repeated post generator in general")*.
  - A post is steered in rounds, not produced in one shot *(from the first post)*: the owner picked a draft, asked for more
    versions of it, added ideas, changed the tense, and went back to an earlier draft. Every round is one short message from
    the owner.
  - Thin notes are enough *(from the first post)*: the owner's notes were one or two lines each time. The rest comes from the
    facts and from what can be looked up in public, never from invention.
- **Non-goals.** Posting to LinkedIn automatically or through its API. Scheduling. Analytics of reach. Posts on other networks.
  Running the SourceLegend Company Page beyond what the strategy says to put on it.
- **Anti-goals.**
  - A post that presents as a feature anything the product's `specs/decisions.md` does not record as built.
  - A post that names Aitee Creative, the legal entity, as the product's brand *(user decision: "Nobody knows Aitee")*.
  - Media showing private code: the site's rule holds (only clips of open-source repositories, as the site's `capture/` makes).
  - A post that promises anything about data sent and stored beyond what the site's privacy page says.
  - Generic AI-written LinkedIn style: hook-bait first lines, a wall of emojis, "Here's what I learned 👇", invented numbers or
    quotes the notes do not contain.

## Constraints

- Lives in this repository, next to the site and with the product's sources readable at `/workspace/sourcelegend` (read-only).
  This repository's `CLAUDE.md` still names `/workspace/codestory`; the folders have moved since.
- Posting is the owner's step: the generator writes text and stops.
- The Company Page is created by the owner from their own account.
- Hashtags and event names are checked, not guessed: the generator marks one it could not confirm. (Neither the event page nor
  the talks page states an official hashtag; `#AICodingSummit` is a guess from its X account `@AICodingSummit`.)
- sourcelegend.ai is live (checked 2026-12-04): facts and posts use the domain.
- The owner's raw notes may name people and companies or repeat what was said in private, so they stay out of git *(user
  decision, 2026-12-04: "it can be gitignored for now")*.

## Approaches

1. **A folder in this repository plus a Claude Code skill (chosen, user decision, 2026-12-04).** Strategy, facts and voice as
   Markdown in `linkedin/`, a project skill `/linkedin-post` that reads them and the post log. The facts sit beside the product
   sources and can be checked against them; the log prevents repeats. Works only where Claude Code runs.
2. **A Claude Project on claude.ai.** The same documents uploaded; notes pasted from anywhere, the phone included. The facts are
   a copy that goes stale unseen, and there is no log unless kept by hand. Kept as a later add-on: A stays the source, the
   Project a copy.
3. **A script against the Claude API.** Only worth it for posting without the owner; dropped, since the owner writes and posts.

## The design

### Where it lives *(builder's call)*

```
linkedin/
  strategy.md     the two goals, the kinds of post, the cadence, the profile and the page
  facts.md        what is true and how it is said
  voice.md        how the owner writes
  posts/          one file per post: <date>-<slug>.md (kind, drafts, posted text), committed
  notes/          one file per post: the raw notes, same name, gitignored
.claude/skills/linkedin-post/SKILL.md
```

This repository's `CLAUDE.md` gains a short section naming `linkedin/` as a third part beside the install side and the
presentation.

### strategy.md

- **Where posts go** *(builder's call, proposed to the owner and not contested)*: on the owner's personal profile, which LinkedIn
  shows to far more people than a company page's posts. A **SourceLegend Company Page** (named after the product; Aitee Creative
  at most in its About text) is the anchor: logo, one line, link to sourcelegend.ai; the owner's profile names it, posts tag it,
  the page reposts them. No Showcase Page.
- **The three kinds of post**, each with what it is for, what it is about, how much SourceLegend it carries, and how it ends: a
  "know me" post carries a line at most and ends on a thought or a question to the reader; a "try it" post ends on the link to
  sourcelegend.ai; a bridge carries one paragraph on the product, the link, and still ends on a question.
- **The shape of a bridge** *(from the first post; the owner chose it over a shorter draft that opened on the problem)*: where
  the owner is; the pattern they see, in short lines; the key line; the owner's own struggle; what they built, that it is free
  and where it runs; the link; a question the reader can answer from their own work.
- **Sources of posts**: events and conversations, the trade's news, the owner's own work with agents (know me); one feature or
  problem at a time, a new release, a clip from the site (try it).
- **Cadence** *(builder's call, a starting point for the owner to change)*: two posts a week, about two "know me" to one "try it";
  a bridge whenever the owner's week gives one (an event, a conversation), in place of either.

### facts.md

Facts the generator may state, each with where it comes from so it can be checked:

- The product: name, domain, motto, the four-line argument, what it is in two sentences (the product's `README.md`,
  `CLAUDE.md`, the site's Home).
- What is built, feature by feature, in the words the site's Features page uses, with the page and clip each can link
  (`function/pages/`, `capture/`, the product's `specs/decisions.md`). Only built features.
- Links: sourcelegend.ai, the Features page and its articles, the install page. A link in a post is bare
  (`sourcelegend.ai`), with no `utm` tags *(user decision, 2026-12-05: "use bare links")*: the name stays in sight, and
  LinkedIn's visits are not counted apart. Tagging each post is a later step, once "try it" posts are regular.
- **The owner's story** *(from the first post)*, the paragraph a bridge reuses, so it is told the same way each time: the owner
  struggled with the problem themselves (their agents wrote more than they could follow; they approved pull requests they did
  not really understand), so they built SourceLegend for it. A post does not call it a hobby project or a side project, or say what it is beside
  *(user decision, 2026-12-05: "maybe let's not mention it at all")*: "I'm building SourceLegend for it".
- **Free**, with its source and its limit: Home says "SourceLegend costs nothing to install and nothing to use"; it runs on the
  reader's machine with their own Claude, whose usage is theirs. A post that says "free" says where it runs too, which answers
  "what is the catch?" before it is asked.
- Names and spellings: SourceLegend (never Code Story), Claude Code, the summit's names; the owner's role (founder).
- **Events** *(from the first post)*: for each event the owner posts about, its official name, dates, where its schedule is
  published, and its hashtag with whether it is confirmed. The owner called this one "agentic coding summit"; it is the AI
  Coding Summit Berlin, 2026-12-04 to 07, schedule at aicodingsummit.com/berlin/schedule-offline, no official hashtag found.
- What is promised about data sent and stored: a pointer to the privacy page, not a copy.
- Hashtags used so far, marked confirmed or not.
- What not to say: deferred features, comparisons with named competitors (the site's non-goal), Aitee Creative as the brand.

### voice.md

How the owner writes: first person, plain, short paragraphs, no hype, at most a few hashtags at the end, emojis rare or none,
English *(builder's call)*. The owner has no earlier posts to learn from (2026-12-04), so it starts from three things: the
owner's own phrasing in the site's texts (Home's argument, the presentation texts); the owner's notes, whose wording a post keeps
and whose English it corrects ("agents write code, we humans lack behind... the CRs are bottleneck" became "agents write the
code, and we humans fall behind... code review becomes the bottleneck"); and what the first post showed *(from the first post)*:

- The owner chose the fuller draft over the short one: a post may take ten short paragraphs if each is one thought.
- Short declarative lines; the key line stands alone on its own line.
- The owner's struggle is told as their own, in the first person, not as the reader's problem.
- While an event is still on, the post is in the present tense ("I'm at", "keeps coming back") *(user decision, 2026-12-04:
  "turn it into present tense. the summit is not over")*.

It grows from there: when the owner edits a generated post before posting, the skill notes what changed and proposes a line for
voice.md. So does a round where the owner rejects a wording.

### The skill `/linkedin-post`

Input: the raw notes, as the argument or the next message, in any language and any order, often one or two lines.

**The first round**

1. Read `strategy.md`, `facts.md`, `voice.md` and the last posts in `posts/`.
2. Decide which kind of post the notes make, and say so; the owner can switch it.
3. Look up what the notes point at *(from the first post)*. For an event: its official name and dates, whether it is still on
   (which sets the tense), its hashtag, and the schedule of the day the owner was there, with the talks that touch the post's
   point. New facts about the event go into `facts.md`.
4. Write two drafts that differ in shape, not in wording: one full, one short or with another opening. Each has a label that
   stays (A, B) and one line saying its angle.
5. Check them before showing: every claim is in the notes, in `facts.md` or in what step 3 found; no feature beyond what is
   built; not a repeat of a recent post's angle.
6. Save the raw notes to `notes/<date>-<slug>.md` (gitignored) and the drafts to `posts/<date>-<slug>.md`.
7. Show the drafts, then: the one it would post and why; **before you post**, the list of what only the owner can check (a
   hashtag not confirmed, each named talk the owner may not have seen, to delete if so); the media to attach (one of the site's
   clips, `function/assets/clip-*.gif`, or a photo the owner took); whether the Company Page should repost it. LinkedIn-sized
   MP4s made by `capture/` are a later step, not part of this design *(builder's call)*.

**The next rounds** *(from the first post)*. The owner answers in a line, and the skill recognises which of these it is:

- **A pick** ("I like A"): recorded in the post's file.
- **More versions of one draft**: four, each with a different angle named in its label (the evidence, the owner's story first,
  a question the event raised, short), numbered under the draft they come from (A1 to A4), with the pick and why.
- **Ideas to add** ("just ideas"): not a rewrite. A few short lines per idea to mix and match, one example of where they fit in
  the picked draft, and anything to watch (a claim that needs its limit, a word that undersells).
- **A change across the post** (tense, length, tone): the picked draft rewritten, and a line for `voice.md` proposed if the
  change is how the owner always wants it.
- **Back to an earlier draft, with everything since**: versions of that draft carrying all the notes and ideas added later.

Every draft of every round is appended to the post's file under its label, with the owner's message that asked for it going to
the notes file, so "go back to the first one" works in a later session too.

**After posting**, the owner may paste the final text; the skill stores it in the post's file as posted and proposes voice.md
lines from the differences.

### The first run

The summit post, already drafted by hand with the owner on 2026-12-04; that session is what the revision of 2026-12-05 comes
from. The build records it rather than writing it again:

- `notes/2026-12-04-ai-coding-summit.md`: the owner's notes in their words, in the order they came (the summit and the repeating
  problem; "agents write code, we humans lack behind. We try to review the code, we lack understanding. The CRs are bottleneck";
  the struggle, the hobby project, free; present tense, the summit is not over).
- `posts/2026-12-04-ai-coding-summit.md`: the drafts under their labels (A and B; A1 to A4 from the day's schedule; the lines for
  the struggle, the project and free; V1 to V4, the first draft with everything added), the pick (A), and the posted text once
  the owner pastes it.
- `facts.md` and `voice.md` start with what this post settled (the owner's story, free, the event, the shape, the tense).

The drafts say "side project"; the text to post drops it, as the owner's story in `facts.md` says.

Still the owner's to check before posting: the hashtag, and which of the named talks they saw.

## Left to the builder

- The exact wording of the three documents and the skill, following the `writing-for-agents` skill for the skill.
- The post file's layout.
- How many past posts the skill reads (enough to spot a repeated angle).
- The angles offered when the owner asks for more versions, beyond the four named.
