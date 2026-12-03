// The clips' stories, one file each (design: Features, "What each clip shows, step by step", and the mockup's screenplays in
// docs/plans/2026-11-27-presentation-texts.md). A step acts, then holds its frame for `hold` ms; `zoom` names what it zooms on.
import type { Clip } from '../record.ts';
import { ask } from './ask.ts';
import { askAi } from './ask-ai.ts';
import { code } from './code.ts';
import { concept } from './concept.ts';
import { codeReview } from './code-review.ts';
import { followUp } from './follow-up.ts';
import { issue } from './issue.ts';
import { main } from './main.ts';
import { mcp } from './mcp.ts';
import { realDiff } from './real-diff.ts';
import { review } from './review.ts';
import { decision, map, story } from './stills.ts';
import { walkThrough } from './walk-through.ts';

export const clips: Clip[] = [main, ask, realDiff, walkThrough, followUp, code, review, issue, concept, codeReview, askAi, mcp,
  map, story, decision];
