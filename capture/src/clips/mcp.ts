// Clip mcp (MCP article, clip 12): start a session from Claude Code, decide in SourceLegend, let Claude Code fix it. The Claude
// Code parts are drawn terminal frames (src/pictures/mcp-terminal.html: "you can use a mocked up terminal", owner, 2026-12-03); the
// SourceLegend parts are recorded from the product, and what Claude Code does there goes through the product's MCP endpoint.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Page } from 'playwright';
import type { Clip } from '../record.ts';
import { baseUrl, captureDir, home, repo } from '../config.ts';
import { caption, click, collapseSidebar, drawPointer, hidePointer, openSession, point } from './util.ts';
import { codeTop, partAt } from './code-review.ts';

/** Review issue R2, "Pending-execution counter is an int", on line 10 of ExecutionTrackingComponent.cs. In the pull request the
 *  reviewer asked "Worth making a long?" and the author answered that no strategy has that many pending executions; here you
 *  overrule that, and Claude Code makes the change. R1 and R3 stay open. */
const R1 = 'th_23f37165504b', R2 = 'th_ff22cf4ca776', R3 = 'th_4e923bea30fc';
const REPLY = 'Make it a long anyway: overflow is the only way it could go negative.';
/** Claude Code's reply as the work-issues skill posts it with update_thread: what it did and how it checked it. */
const FIXED = 'Made `_pendingExecutions` a `long` (line 10). `Interlocked.Increment`, `Decrement` and `CompareExchange` take a `long` '
  + 'too, so no other line changes. `dotnet build src/Polly.Core`: 0 errors.';
const FILE = 'src/Polly.Core/Utils/Pipeline/ExecutionTrackingComponent.cs', LINE_10 = '    private int _pendingExecutions;';

/** A tool of the product's MCP endpoint, called as the plugin calls it (POST /mcp with the server's token); its structured answer. */
async function tool(name: string, args: Record<string, unknown>): Promise<any> {
  const token = process.env.SOURCELEGEND_MCP_TOKEN?.trim() || readFileSync(join(home, 'mcp-token'), 'utf8').trim();
  const r = await fetch(`${baseUrl}/mcp`, { method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }) });
  const j = await r.json() as { result?: { isError?: boolean; content: { text: string }[]; structuredContent?: unknown } };
  if (!r.ok || !j.result || j.result.isError) throw new Error(`MCP ${name}: ${r.status} ${j.result?.content[0]?.text ?? JSON.stringify(j)}`);
  return j.result.structuredContent;
}

/** Terminal frame n: the drawn Claude Code, its blocks up to n. */
const terminal = (n: number) => async (p: Page) => {
  await p.goto(`${pathToFileURL(join(captureDir, 'src', 'pictures', 'mcp-terminal.html')).href}?at=${n}`);
  await p.locator('body[data-ready="1"]').waitFor();
};

const issuesMenu = (p: Page) => p.locator('.cmenu').filter({ has: p.locator('.cmenu-row') });
const r2Row = (p: Page) => p.locator('.cmenu-row').filter({ hasText: 'R2 — Pending' });
const codeView = (p: Page) => p.locator('cs-code-view').first();
const thread = (p: Page) => codeView(p).locator(`cs-thread[data-thread="${R2}"]`);
const comment = (p: Page, text: string) => thread(p).locator('.th-comment').filter({ hasText: text }).first();
const composer = (p: Page) => thread(p).locator('.th-composer');

/** The issues list, R2's row pointed at (the tip in its blank right part, its text left readable). */
async function issues(p: Page) {
  await p.mouse.move(5, 300);
  await click(p, p.locator('button.tb-comments'));
  await point(p, r2Row(p));
  const b = (await r2Row(p).boundingBox())!;
  await drawPointer(p, b.x + b.width - 60, b.y + b.height / 2);
}
/** R2's row opens its code; the code docked right, beside the map. */
async function openR2(p: Page) {
  await r2Row(p).click();
  await codeView(p).locator('.view-lines').first().waitFor({ timeout: 15000 });
  const right = codeView(p).locator('.cv-head button[title^="Dock right"]');
  if (await right.getAttribute('aria-pressed') !== 'true') await right.click();
  await hidePointer(p); await p.mouse.move(5, 300); await p.waitForTimeout(600);
}

/** The owner's mockup (MCP, clip 12) on Polly #1579. In Claude Code, on delay-pipeline-disposal in ~/src/Polly, you ask it to open
 *  the pull request in SourceLegend: start-session gathers the pull request, its review threads and issue #1578 and starts the
 *  session. The cut, then that session: the stored `change` session (made from the page, not by this call). You open issue R2,
 *  reply and mark it Fix it. Back in Claude Code, work-issues reads the fix list, makes the counter a long, checks the build,
 *  replies on R2 and resolves it (for real, through /mcp, as the skill does); SourceLegend shows R2 resolved, with Claude Code's
 *  reply. The terminal is drawn and calls no Claude. Fix it, the reply and the resolve change the database: record from a fresh
 *  copy of the home (CAPTURE_HOME). */
export const mcp: Clip = { name: 'mcp', budget: 2 * 1048576, steps: [
  { note: 'set up: R2 as kept, and the code the edit changes', hold: 0, act: async (_p, k) => {
    const t = (await tool('list_threads', { session: k.change, status: 'all' })).threads.find((x: { id: string }) => x.id === R2);
    if (!t || t.status !== 'active' || t.fix || t.comments.length !== 1)
      throw new Error('R2 is not as kept: record mcp from a fresh copy of the kept home (CAPTURE_HOME=<copy>/home)');
    if (readFileSync(join(repo, FILE), 'utf8').split('\n')[9] !== LINE_10) throw new Error(`line 10 of ${FILE} is not the one the edit changes`);
  } },
  { note: 'Claude Code in ~/src/Polly: you ask it to open PR 1579 in SourceLegend', hold: 2400, act: terminal(1) },
  { note: 'start-session: the server answers, the sources file', hold: 3000, act: async p => {
    const r = await tool('list_repos', {});                              // what the drawn answer abbreviates
    if (r.repos[0]?.repo !== '.' || !r.repos[0].branches.some((b: { name: string; where: string }) => b.name === 'delay-pipeline-disposal' && b.where === 'checked out'))
      throw new Error(`list_repos: ${JSON.stringify(r)}`);
    await terminal(2)(p);
  } },
  { note: 'it gathers the pull request, its review threads and issue #1578', hold: 3400, act: terminal(3) },
  { note: 'create_session with that context; the session\'s link', hold: 3600, act: terminal(4) },
  { note: 'the wait, cut', hold: 1300, act: async p => { await caption(p, 'Claude reads the branch · 5½ minutes cut'); } },
  { note: 'the link opens the session', hold: 2600, act: async (p, k) => { await openSession(p, k.change); await collapseSidebar(p); } },
  { note: 'its issues, from the pull request\'s review', hold: 2200, zoom: p => [issuesMenu(p)], act: issues },
  { note: 'R2 at its line: "Worth making a long?", and the author\'s no', hold: 3200,
    zoom: p => [thread(p).locator('.th-head'), thread(p).locator('.th-comment').first()], act: async p => {
      await openR2(p);
      await thread(p).waitFor();
      await partAt(p, thread(p), await codeTop(p));
    } },
  { note: 'you reply: make it a long anyway', hold: 2400, zoom: p => [thread(p).locator('.th-comment').first().locator('p').last(), composer(p)], act: async p => {
    await partAt(p, composer(p), 560);
    await thread(p).locator('textarea[aria-label="Reply"]').focus();
    await p.keyboard.type(REPLY, { delay: 20 });
    const post = thread(p).locator('button.th-post');
    await point(p, post);
    const b = (await post.boundingBox())!;                             // the tip on the button's edge, its label left readable
    await drawPointer(p, b.x + b.width - 6, b.y + b.height - 4);
  } },
  { note: 'posted, and R2 marked Fix it', hold: 2800, zoom: p => [thread(p).locator('.th-head'), comment(p, REPLY)], act: async p => {
    await thread(p).locator('button.th-post').click();
    await comment(p, REPLY).waitFor();
    await hidePointer(p);
    await partAt(p, thread(p), await codeTop(p));
    const fix = thread(p).locator('button.th-fix');
    await click(p, fix);
    await thread(p).locator('button.th-fix[aria-pressed="true"]').waitFor();
    const b = (await fix.boundingBox())!;                              // the pointer on the button's edge, its label left readable
    await drawPointer(p, b.x + b.width - 6, b.y + b.height - 4);
  } },
  { note: 'back in Claude Code: fix R2', hold: 2000, act: terminal(5) },
  { note: 'work-issues: the session is ready; the fix list', hold: 3600, act: async (p, k) => {
    const w = await tool('wait', { session: k.change, seconds: 50 });  // the calls the drawn frame shows, made for real
    if (w.state !== 'done' || w.session.status !== 'ready') throw new Error(`wait: ${JSON.stringify(w).slice(0, 300)}`);
    const list = (await tool('fix_list', { session: k.change })).threads as { id: string; fix: boolean }[];
    if (list.map(t => t.id).join() !== [R3, R1, R2].join() || !list[2].fix) throw new Error(`fix_list: ${list.map(t => `${t.id} ${t.fix}`).join(', ')}`);
    await terminal(6)(p);
  } },
  { note: 'the edit: the counter a long; the build', hold: 3800, act: terminal(7) },
  { note: 'it replies on R2 and resolves it', hold: 3000, act: async p => {
    const t = await tool('update_thread', { thread: R2, status: 'resolved', body: FIXED });
    if (t.status !== 'resolved') throw new Error(`update_thread: ${JSON.stringify(t).slice(0, 300)}`);
    await terminal(8)(p);
  } },
  { note: 'in SourceLegend: R2 resolved', hold: 2200, zoom: p => [issuesMenu(p)], act: async (p, k) => {
    await openSession(p, k.change); await collapseSidebar(p);
    await issues(p);
    await r2Row(p).filter({ hasText: 'Resolved' }).waitFor();
  } },
  { note: 'Claude Code\'s reply on R2', hold: 4000, zoom: p => [thread(p).locator('.th-head'), comment(p, 'Made')], act: async p => {
    await openR2(p);
    const g = codeView(p).locator('.cv-glyph-folded').first();       // a resolved thread is folded to its mark
    const b = (await g.boundingBox())!;
    await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    await thread(p).waitFor(); await p.mouse.move(5, 300);
    await partAt(p, thread(p), await codeTop(p));
  } },
] };
