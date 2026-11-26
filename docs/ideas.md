
# SourceLegend

the probably best product name for now is 
- legend explains you the map or chart
- legend is a story
- legend sounds like legendary

we need to build this in the concept


## The main reasoning is this:
Agentic Engineering it speeded up development significantly

Planning/Brainstorming - human needed, but much faster at the beginning, 
Implementation - much fatser
- coding is solved (Carpathy)
Code Reviews - bottleneck
- agentic review is fine (solved)
- actaul reviewing code can be done by agent
- but then human needs to decide on the findings
Testing 
- solved (TDD)

The humas are there to decide
- decisions are quite quick if there is the understanding

**The real bottleneck is the understanding**
The other problems are mostly solved.
The understanding can be speeded up


Humans are typically better at understanding complex concepts images and diagrams then from text.

Claude will explain things, it can draw diagrams. But they are typically not interactive.

SourceLegend makes it interactive.

## Ownership on code
Developers are deciding if to go fast and loose ownership. Or slow, do things more manually and keep the ownership on the code. 
With SourceForge - they can go fast but keep the ownership.
Review not code but architecture. 

## Summary

Describe what it does
Short GIF prompt, diagrams, relations...


# Features




## Summary

List of features. Each with a short gif like video
Summary page with a teaser for every feature.
Then link to detail.

## Feature Details

Here each feature has its own article

### Sessions and Main Chat

Organization into sessions

1. Start a session by asking a question.
 link to diff section
 you can add a code review (just link to issues)
 or you can start directly from claude (link on installing MCP)
2. see diagrams
The main story is organized into steps
each step can have multiple diagrams
you can 
- dig deeper
- ask AI 
- if we work in change mode, we see the diffs in diagrams
- go to code

3. Ask followup questions
session is extended
there can be multiple walkthroughs if needed

### PRs , git diffs
 start session - select PR or prompt it
  git - select a branch or PR
configure branches and diffs
update on new changes


### How it works
The server
How it use local claude. It needs subscription
It runs claude in your project
Sees the project claude.md, rules etc and all context details - so no extra setup needed
Uses local database to store sessions
Use git diff to highlight changes
Language server is not neccessary but if installed, it helps with "Go to definition", "See all references"

### Issues
start with CR (start session page)
issues are displayed
ask AI follow up questions
answer them
mark the for claude to be fixed

### MCP
how to use from claude
starting a session
fixing issues










