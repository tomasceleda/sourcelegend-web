# The LinkedIn strategy

What the owner's LinkedIn posts are for, where they go and what kinds there are. Designed in
[docs/specs/2026-12-04-linkedin-design.md](../docs/specs/2026-12-04-linkedin-design.md). The posts have two goals: people know
the owner, and people try SourceLegend. Each post is written for one of them, or bridges the two.

## Where posts go

- **Posts go on the owner's personal profile.** LinkedIn shows a person's posts to far more people than a company page's.
- **A Company Page named SourceLegend is the anchor.** Posts tag it, and it reposts them. It has no posts of its own and no
  Showcase Page. Aitee Creative appears at most in its About text.

The owner's steps, once:

- [ ] Create the Company Page **SourceLegend**: the logo from `oauth-logo/sourcelegend-512.png`, the tagline "Agents write the
  code. You read the legend.", the website `sourcelegend.ai`.
- [ ] On the owner's profile, add the current position *Founder* at that page.
- [ ] Tell Claude the page exists: `facts.md`'s *Names* then says so, and posts start tagging `@SourceLegend`.

## The three kinds

| Kind | What it is for | What it is about | How much SourceLegend | How it ends |
|---|---|---|---|---|
| **Know me** | People know the owner | What the owner sees and thinks: an event, a conversation, the trade's news, an opinion on agentic coding or on understanding code | One line at most, often none | A thought, or a question to the reader |
| **Try it** | People try SourceLegend | One feature or one problem it solves, with a clip of the real product | The whole post | The link to its page on sourcelegend.ai |
| **Bridge** | Both | Something the owner lived through, and the problem it shows | One paragraph: the owner's struggle, what they built, free and where it runs, the link | A question the reader can answer from their own work |

In every kind the problem is stated as the trade's, not as "you need this product".

## The shape of a bridge

1. Where the owner is, or what happened.
2. The pattern they see, in short lines.
3. The key line, alone: "Understanding is the bottleneck now."
4. The owner's own struggle with it.
5. What they built: SourceLegend, in one sentence, free, and where it runs.
6. The link.
7. A question the reader can answer from their own work.

## Sources of posts

- **Know me:** events and meetups; a conversation with another developer; something in the trade's news; the owner's own work
  with agents that week, what went well and what did not.
- **Try it:** one feature at a time, from `facts.md`; a new release; a clip from the site; a question a user asked.
- **Bridge:** any of the first group that shows the problem SourceLegend is for.

## Cadence

A starting point, the owner's to change: two posts a week, about two "know me" to one "try it". A bridge takes the place of
either whenever the owner's week gives one. A post about an event goes out while the event is on, or the day after.
