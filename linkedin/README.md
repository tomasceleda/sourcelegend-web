# LinkedIn posts

Your LinkedIn strategy, the facts a post may state, your voice and the log of posts. Claude writes the drafts; you post.

## Writing a post

In Claude Code, in this repository, type `/linkedin-post` and your raw notes, in any language and any order:

    /linkedin-post was at a meetup, everyone complains about review queues

You get two drafts, A and B, which one Claude would post, and a list of what to check before posting. Then steer it, one line
at a time:

- **Pick one:** "I like A"
- **More versions of it:** "make A into more versions"
- **Ideas to add:** "add that I struggled with this myself. just ideas"
- **A change across the post:** "turn it into present tense", "shorter"
- **Back to an earlier draft:** "go back to A, with everything since"

When you have posted, paste the final text. Claude keeps it and learns your voice from what you changed.

## What is where

- `strategy.md`: where posts go, the three kinds of post, how often. Your steps for the Company Page are in it.
- `facts.md`: what a post may say about SourceLegend, each fact with its source.
- `voice.md`: how you write.
- `posts/`: one file per post, with every draft under its label and the text you posted.
- `notes/`: your raw notes, one file per post. Not in git, since notes can name people.
