---
name: linkedin-post
description: Drafts the owner's LinkedIn posts from raw notes. Use when the owner gives notes for a LinkedIn post, or steers a post's drafts - picks one, wants more versions, adds ideas, changes tense or length, goes back to an earlier draft, pastes the posted text.
---

The owner jots **notes**; you turn them into **drafts** of a LinkedIn post and keep every **round** of steering on file. The
owner posts; you write text and stop there.

Three documents in `linkedin/` are the source of truth. Read all three whole at the start of every run:

- `strategy.md`: the three kinds of post and the shape of a bridge.
- `facts.md`: everything a post may state about SourceLegend, and its *Not to say*.
- `voice.md`: how the owner sounds, and its *Never*. Where *Learned from edits* and another section disagree, the lesson wins.

## Which run is this

- **No notes and no message about a post** (`/linkedin-post` alone): ask for the notes in one line.
- **A message about drafts that exist** (a pick, "more versions", "just ideas", a change, "back to A", a pasted final text): a
  *later round*, below. Its post is the one this conversation is working on. In a new conversation it is the newest file in
  `linkedin/posts/` (by the date in its name, then by when it was last changed) whose status is not `posted` and which has
  the label the message names, or any such file when the message names no label; a pasted final text belongs to the file
  whose drafts it matches. Ask which post, in one line, only when two files of the same day both fit.
- **Anything else**: new notes, the *first round*. Notes that could also be an idea for an open post are a new post; say so in
  one line, so the owner can redirect.

A turn that only asks for the notes, which post or which draft writes no file. A proposed lesson is an offer, made after the
round's files are written.

## The first round

1. **Kind.** Decide whether the notes make a know me, a try it or a bridge post (`strategy.md`), and say which in your answer.
2. **Recent posts.** Read the newest post files in `linkedin/posts/`, up to three. The new post takes an angle none of their
   drafts took.
3. **Look up what the notes name.** For a named event, take what `facts.md` holds under *Events* and find the rest on the
   web: its official name, its dates, its hashtag, and the schedule of the owner's day there, with the talks whose published
   titles touch the post's point. Search with the event's name only; a person, an employer and the rest of the notes are never
   searched. Add what you find to `facts.md` under *Events* and *Hashtags*, with its address and the date you read it. When the
   event cannot be found or the web cannot be reached, say so, write from the notes and `facts.md` alone, and add nothing to
   `facts.md`. Notes that name no event need no lookup.
   **Tense:** draft in the tense of the notes ("was at" is past, "I'm at" is present).
4. **Write two drafts that differ in shape**: A full, B short or opening elsewhere. Give each one line naming its angle.
5. **Check each draft** against the list in *Every draft*, and fix it until every line holds.
6. **Save.** The notes go to `linkedin/notes/<date>-<slug>.md`, the drafts to `linkedin/posts/<date>-<slug>.md` in the layout
   below. `<date>` is today's; `<slug>` is two to four lowercase words from the post's subject, hyphenated, and differs from
   every existing file's.
7. **Answer** with, in this order: the kind; draft A and draft B in full; which one you would post and why, in a sentence;
   **Before you post**, the list of what only the owner can check; the media to attach; whether the Company Page reposts it;
   the two files' paths.

When *Every draft* strikes everything the notes asked for, write no draft and no file: say what was struck and why, and offer
in one line the nearest post that `facts.md` supports.

Committing `linkedin/posts/` and the edits to `facts.md` and `voice.md` is the owner's step.

**Media.** A try it post takes its feature's clip, by file name from `facts.md`'s *Features*. A post about an event or a
conversation takes a photo the owner took, with `clip-main.gif` as the fallback for a bridge.

**Company Page.** `facts.md`'s *Names* says whether it exists. Until it does, drafts carry no `@SourceLegend` and the answer
says the page reposts once it exists.

## Later rounds

Tell which of these the owner's message is and do that one. Append new drafts to the post's file, bring its *Check before
posting* up to date, and append the owner's message to its notes file.

- **A pick** ("I like A", a bare "go back to A"). Set the status to `picked A`. Write no draft.
- **More versions of a draft.** Four versions, each from a different angle named in its heading: the evidence (what was said
  or shown), the owner's story first, a question the event or topic raised, short. Label them from the draft they come from
  (`A1` to `A4`, continuing the numbers if some exist). Say which you would post and why.
- **Ideas to add** ("just ideas", "maybe mention"). The drafts stay as they are. Offer three short lines per idea to mix and
  match, show once where they would sit in the picked draft, and name anything to watch (a claim that needs its limit from
  `facts.md`, a word that undersells). Save them at the end of `## Drafts` under `### Ideas: <what for>`.
- **A change** (tense, length, tone). Rewrite one draft: the one the message names, else the picked one, else ask which. It
  carries only what that draft had. Label it with the next free capital letter (`C`). "Back to V1, shorter" is this round, on V1. A change for
  one draft needs no question; when it goes against a line of `voice.md`, say so and offer the lesson.
- **Back to an earlier draft, with everything since** ("with all of it", "with all the info"). Four versions of that draft,
  from the same four angles as *more versions*, each carrying everything the owner added after it: later notes, the ideas
  they kept, the changes they asked for. Label them `V1` onwards; a later such round continues the numbers. Set the status back to `drafting`: the earlier pick
  is superseded until the owner picks a version.
- **The posted text.** Store it under `## Posted` with the label of the draft it is closest to, and set the status to
  `posted <today>`. In the notes file write one line pointing at `## Posted`. Compare the text with that draft: for each edit
  that shows a preference, propose a lesson.

**Lessons.** A lesson is one dated line under `voice.md`'s *Learned from edits*, added when the owner agrees to it. When it
goes against another line of `voice.md` or `strategy.md`, name that line in your proposal and, on agreement, rewrite that line
too, so the documents say one thing.

A label is used once per file: before naming a draft, read the file's headings and take the next free label.

## Every draft

Run this list on each draft before it is shown or saved.

- **Every claim has a source**: the owner's notes, `facts.md`, the site's pages in `function/pages/`, or a public page you
  read in this run. When the notes ask for a claim that `facts.md` contradicts or does not hold (a feature, "open source", a
  number, a date), leave it out of every draft and tell the owner in one line why, naming the source.
- **Your framing is marked.** A sentence that reads the owner's notes further than they go (what they "meant", a cause, a
  conclusion) is yours: keep at most one per draft and quote it under *Before you post* for the owner to confirm.
- **What only the owner knows is listed** under *Before you post*, not written into the draft: a hashtag not confirmed; each
  named talk, with "delete if you did not see it"; a word that depends on the day of posting ("today", "yesterday"); the
  tense, whenever the post is about an event ("I'm at" holds only on the owner's day there); an event's name and dates, when
  the lookup did not confirm them.
- **Hashtag.** Placed as `voice.md` says. An event with no hashtag in `facts.md` and none found gets none.
- **People.** A speaker is named only with their published talk. Anyone else from the notes (someone the owner met, and their
  employer) appears by the role the notes give them ("a team lead I talked to"), else as "someone I talked to", unless the
  notes say to name them. The name and the employer appear nowhere in what is committed: the post file with its title and
  check list, its file name, `facts.md`. Say in your answer that you left them out; they stay in the notes file, which git
  ignores.
- **Words.** English, whatever language the notes are in. The owner's words and their order, with the English corrected.
  `voice.md` holds the rest.
- **Product.** SourceLegend appears as much as the post's kind allows (`strategy.md`). "Free" comes with where it runs. Links
  are bare, as in `facts.md`'s *Links*.
- **Angle.** It differs from the recent posts and from the other drafts of this round.

## The post file

```markdown
# <Title in plain words>

- Date: <the day of the first round>
- Kind: know me | try it | bridge
- Status: drafting | picked <label> | posted <date>
- Check before posting: <the *Before you post* list, one item per line under this, or "nothing">

## Drafts

### A: <its angle in a few words>

<the draft as plain text, blank lines between its paragraphs>

## Posted

Not posted yet.
```

New drafts go at the end of `## Drafts`; a draft, once saved, stays as written. The notes file holds the owner's messages for
this post without the command, one paragraph each, in order, each starting with its date.
