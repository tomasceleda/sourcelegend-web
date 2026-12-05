---
name: linkedin-post
description: Drafts the owner's LinkedIn posts from raw notes. Use when the owner gives notes for a LinkedIn post, or steers a post's drafts - picks one, wants more versions, adds ideas, changes tense or length, goes back to an earlier draft, pastes the posted text.
---

The owner jots **notes**; you turn them into **drafts** of a LinkedIn post and keep every **round** of steering on file. The
owner posts; you write text and stop there.

Three documents in `linkedin/` are the source of truth. Read all three whole at the start of every run:

- `strategy.md`: the three kinds of post and the shape of a bridge.
- `facts.md`: everything a post may state about SourceLegend, and its *Not to say*.
- `voice.md`: how the owner sounds, and its *Never*.

## Which run is this

- **No notes and no message about a post** (`/linkedin-post` alone): ask for the notes in one line, write no file, stop.
- **A message about drafts that exist** (a pick, "more versions", "just ideas", a change, "back to A", a pasted final text): a
  *later round*, below. The post it means is the newest file in `linkedin/posts/` whose status is not `posted`; when two such
  files fit the message, ask which in one line.
- **Anything else**: new notes, the *first round*.

## The first round

1. **Kind.** Decide whether the notes make a know me, a try it or a bridge post (`strategy.md`), and say which in your answer.
2. **Recent posts.** Read the three newest files in `linkedin/posts/`. The new post takes an angle none of them took.
3. **Look up what the notes point at.** For an event, find on the web: its official name, its dates and whether it is still on
   today (that sets the tense), its hashtag, and the schedule of the day the owner was there, with the talks whose published
   titles touch the post's point. Search with the event's name only: the rest of the notes stays here. Add what you find to
   `facts.md` under *Events* and *Hashtags*, each with its address and whether it is confirmed. When the event cannot be found
   or the web cannot be reached, say so, write from the notes and `facts.md` alone, and put the event's name, dates and hashtag
   under *Before you post*.
4. **Write two drafts that differ in shape**: A full, B short or opening elsewhere. Give each one line naming its angle.
5. **Check each draft** against the list in *Every draft*, and fix it until every line holds.
6. **Save.** The notes go to `linkedin/notes/<date>-<slug>.md`, the drafts to `linkedin/posts/<date>-<slug>.md` in the layout
   below. `<date>` is today's; `<slug>` is two to four lowercase words from the post's subject, hyphenated, and differs from
   every existing file's.
7. **Answer** with, in this order: the kind; draft A and draft B in full; which one you would post and why, in a sentence;
   **Before you post**, the list of what only the owner can check; the media to attach, by file name from `facts.md`'s
   *Features* or "a photo you took"; whether the Company Page should repost it.

## Later rounds

Tell which of these the owner's message is, do that one, and append the result to the post's file and the owner's message to
its notes file.

- **A pick** ("I like A"). Set the status to `picked A`. Write no draft.
- **More versions of a draft.** Four versions, each from a different angle named in its heading: the evidence (what was said
  or shown), the owner's story first, a question the event or topic raised, short. Label them from the draft they come from
  (`A1` to `A4`). Say which you would post and why.
- **Ideas to add** ("just ideas", "maybe mention"). The drafts stay as they are. Offer three short lines per idea to mix and
  match, show once where they would sit in the picked draft, and name anything to watch (a claim that needs its limit from
  `facts.md`, a word that undersells). Save them under `### Ideas: <what for>`.
- **A change across the post** (tense, length, tone). Rewrite the picked draft under the next free label. If the change is how
  the owner would want every post, propose one line for `voice.md`'s *Learned from edits* and add it when the owner agrees.
- **Back to an earlier draft, with everything since.** Four versions of that draft carrying every note and idea added after
  it, labelled `V1` onwards; a later such round continues the numbers.
- **The posted text.** Store it under `## Posted`, set the status to `posted <today>`, and compare it with the draft it came
  from: for each edit that shows a preference, propose a line for *Learned from edits*, and add those the owner agrees to.

A label is used once per file: before naming a draft, read the file's headings and take the next free label.

## Every draft

Run this list on each draft before it is shown or saved.

- **Every claim has a source**: the owner's notes, `facts.md`, or a public page you read in this run. A claim with none comes
  out. When the notes ask for a claim that `facts.md` contradicts or does not hold (a feature, "open source", a number), leave
  it out of every draft and tell the owner in one line why, naming the source.
- **What only the owner knows is marked.** A hashtag not confirmed, a talk the owner may not have attended, a date: each is
  listed under *Before you post*, and each named talk says "delete if you did not see it".
- **People.** A speaker is named only with their published talk. Anyone else from the notes (someone the owner met, and their
  employer) appears as "a developer I talked to" unless the notes say to name them; tell the owner you left the name out. The
  name stays in the notes file, which git ignores.
- **Words.** English, whatever language the notes are in. The owner's words and their order, with the English corrected.
  `voice.md` holds the rest.
- **Product.** SourceLegend appears as much as the post's kind allows (`strategy.md`). "Free" comes with where it runs. Links
  are bare, as in `facts.md`'s *Links*.
- **Angle.** It differs from the three newest posts and from the other drafts of this round.

## The post file

```markdown
# <Title in plain words>

- Date: 2026-12-04
- Kind: know me | try it | bridge
- Status: drafting | picked <label> | posted <date>
- Check before posting: <one item per line under this, or "nothing">

## Drafts

### A: <its angle in a few words>

<the draft as plain text, blank lines between its paragraphs>

## Posted

Not posted yet.
```

New drafts go at the end of `## Drafts`, above `## Posted`; earlier drafts are never edited. The notes file is the owner's
messages for this post, one paragraph each, in order, each starting with its date.
