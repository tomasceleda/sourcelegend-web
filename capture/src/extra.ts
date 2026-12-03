// Spends the owner's Claude time: run only on the owner's word (given 2026-12-02 for the clips concept and code-review). Makes, with real
// Claude and through the product's UI, the stored data of two clips, then repacks the archive and names the new session in
// sessions.json (`concept`):
// 1. concept: a session with no branch picked, asking CONCEPT; every step and view visited; in the step on opening the circuit, one
//    block's subdiagram drawn (a click on a block that opens into one); its data flow drawn if the step lacks it; and Ask AI on a box
//    of that flow with WHY.
// 2. code-review: in the kept session (`change`), issue R1's thread asks Claude NEGATIVE. The clip posts the reply and marks Fix it itself.
// `npm run extra`. `--dry`: the stand-in claude, spending nothing; the clicks are tried on the kept session, and every call fails.
// `--until visit`: stop after the session is made and visited (to look at it before the picks). `--resume <id>`: go on with that
// session in the working home, without restoring the archive; what is done already is not asked again. `--step <id> --block <id>
// --box <id>`: the picks (else the step whose title says "open", its first block that opens into a subdiagram, its box that says "open").
// The run of 2026-12-02 picked `--step s6 --block b2 --box b6`: no block of s6's flow is marked as opening, so b2 is drawn from its menu.
// A dry run without --resume restores the archive over the working home: never run one while the working home holds unpacked work.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { chromium, type Page } from 'playwright';
import { archive, baseUrl, home, sessionsFile, viewport, work } from './config.ts';
import { log, pack, visitAll, waitIdle } from './generate.ts';
import { claudeLog, startProduct } from './product.ts';
import { checkWorkOutsideGit, setup } from './setup.ts';

export const CONCEPT = 'How does the circuit breaker decide to open?';
export const WHY = 'Why does the circuit open here and not in the strategy?';
export const NEGATIVE = 'Can the count ever go negative?';

const args = process.argv.slice(2);
const opt = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const dry = args.includes('--dry'), resume = opt('--resume'), until = opt('--until');
const want = { step: opt('--step'), block: opt('--block'), box: opt('--box') };

type Block = { id: string; title: string; text: string; decision: boolean; expandable: boolean; sub: string | null };
type Flow = { id: string; layout: string; title: string; blocks: Block[] };
type Step = { id: string; title: string; text: string; flow: string | null; data: string | null };
type Job = { status: string; error: string | null };
type Comment = { body: string; author: { kind: string }; run: { status: string; error: string | null } | null };
type Thread = { id: string; anchor: { kind: string; flow?: string; block?: string }; fix: boolean; comments: Comment[] };
type Detail = {
  map: { walkthroughs: { steps: Step[] }[]; flows: Flow[]; dataFlows: { id: string }[] } | null;
  drawings: { id: string; parentFlow: string; parentBlock: string; flow: Flow }[]; draws: Job[]; fills: Job[]; viewDraws: Job[];
  views?: { id: string; step: string; view: string; parentItem: string | null }[]; dataFills?: { flow: string; item: string }[]; threads: Thread[];
};
type Summary = { id: string; status: string; busy: boolean; title: string | null };
const get = async <T>(path: string) => await (await fetch(`${baseUrl}${path}`)).json() as T;
const detail = (id: string) => get<Detail>(`/api/sessions/${id}`);
const live = (jobs: Job[] | undefined) => (jobs ?? []).filter(j => j.status === 'queued' || j.status === 'working').length;

/** The kept data in the working home. An archive made before the product's rename (its D56) holds codestory.db: it is renamed. */
function restore() {
  rmSync(home, { recursive: true, force: true });
  mkdirSync(work, { recursive: true });
  execFileSync('tar', ['-xzf', archive, '-C', work]);
  for (const end of ['', '-wal', '-shm'])
    if (existsSync(join(home, `codestory.db${end}`))) renameSync(join(home, `codestory.db${end}`), join(home, `sourcelegend.db${end}`));
}

/** Waits until nothing runs for the session: no turn, draw, view, data fill (they don't count as busy) or answer in a thread. */
async function settle(id: string, maxMin = 30) {
  const until = Date.now() + maxMin * 60_000;
  let last = '';
  for (;;) {
    const s = (await get<Summary[]>('/api/sessions')).find(x => x.id === id), d = await detail(id);
    const answers = d.threads.flatMap(t => t.comments).filter(c => c.run && (c.run.status === 'queued' || c.run.status === 'working')).length;
    const now = `${s?.status} busy=${s?.busy} draws=${live(d.draws)} views=${live(d.viewDraws)} fills=${live(d.fills)} answers=${answers}`;
    if (now !== last) { log('session', id, now); last = now; }
    if (s && !s.busy && s.status !== 'generating' && !live(d.draws) && !live(d.viewDraws) && !live(d.fills) && !answers) {
      for (const [what, jobs] of [['draw', d.draws], ['view', d.viewDraws], ['fill', d.fills]] as const)
        for (const j of jobs ?? []) if (j.status === 'error') log(`  a ${what} failed:`, (j.error ?? '').split('\n')[0]);
      return d;
    }
    if (Date.now() > until) throw new Error(`session ${id} still busy after ${maxMin} minutes`);
    await new Promise(r => setTimeout(r, 3000));
  }
}

/** A new session as a user starts one: the prompt, no branch picked (so no diff), Start. */
async function startConcept(page: Page): Promise<string> {
  await page.goto(`${baseUrl}/`);
  await page.locator('#new-prompt').fill(CONCEPT);
  if (await page.locator('.ns-chip-open').count()) throw new Error('a branch is picked already; the concept session has none');
  await page.locator('.ns-start').click();
  await page.waitForURL(/\/s\/s_[a-f0-9]{12}/);
  return page.url().match(/\/s\/(s_[a-f0-9]{12})/)![1];
}

/** The step, its control flow, the block to draw and the box to ask about: the options, else the step on opening the circuit. */
function pick(d: Detail) {
  if (!d.map) throw new Error('the session has no map');
  const flows = new Map(d.map.flows.map(f => [f.id, f]));
  const graph = (s: Step) => { const f = s.flow ? flows.get(s.flow) : undefined; return f?.layout === 'graph' ? f : undefined; };
  const todo = (f: Flow) => f.blocks.filter(b => b.expandable && !b.sub && !b.decision);
  const open = (t: string) => /\bopen/i.test(t);
  const steps = d.map.walkthroughs.flatMap(w => w.steps).filter(s => graph(s) && (want.step ? s.id === want.step : todo(graph(s)!).length > 0));
  const step = want.step ? steps[0] : [...steps].sort((a, b) => Number(open(b.title)) * 2 + Number(open(b.text)) - Number(open(a.title)) * 2 - Number(open(a.text)))[0];
  if (!step) throw new Error(`no step with a control flow${want.step ? ` named ${want.step}` : ' and a block to draw'}`);
  const flow = graph(step)!;
  const blocks = want.block ? flow.blocks.filter(b => b.id === want.block) : [...todo(flow)].sort((a, b) => Number(/open|trip|threshold|break|fail/i.test(b.title)) - Number(/open|trip|threshold|break|fail/i.test(a.title)));
  const block = blocks[0];
  if (!block) throw new Error(`no block to draw in ${flow.id}`);
  const box = want.box ? flow.blocks.find(b => b.id === want.box) : flow.blocks.find(b => open(b.title) && !b.decision && b.id !== block.id) ?? block;
  if (!box) throw new Error(`no box ${want.box} in ${flow.id}`);
  return { step, flow, block, box };
}
type Pick = ReturnType<typeof pick>;

const stage = (p: Page) => p.locator('#flowstage');
const fbox = (p: Page, flow: string, block: string) => stage(p).locator(`.fbox[data-flow="${flow}"][data-block="${block}"]`);

/** The step's control flow on screen. */
async function openFlow(page: Page, id: string, t: Pick) {
  await page.goto(`${baseUrl}/s/${id}`);                                   // the page keeps the view last shown: the map may be hidden
  await page.locator(`#panel .ch-head[data-ref="step:${t.step.id}"]`).click({ timeout: 60_000 });
  await page.locator('button[data-view=control]').click();
  const up = page.locator('cs-crumb-bar').getByRole('button', { name: /^step: / });   // the page keeps a subdiagram entered: back to the step's level
  if (await up.count() && await up.getAttribute('aria-current') === null) await up.click();
  await fbox(page, t.flow.id, t.block.id).waitFor({ timeout: 15_000 });
}

/** A click on a block that opens into a subdiagram not drawn yet draws it, and enters it once drawn (D28). */
async function drawSub(page: Page, id: string, t: Pick) {
  if ((await detail(id)).drawings.some(x => x.parentFlow === t.flow.id && x.parentBlock === t.block.id)) { log('subdiagram drawn already'); return; }
  await openFlow(page, id, t);
  const b = fbox(page, t.flow.id, t.block.id);
  if (await b.evaluate(e => e.classList.contains('todo'))) await b.locator('.fb-t').click();   // its title: a method line in the box is a link of its own
  else {                                                                  // any graph block can be drawn from its menu (D28)
    await b.locator('.fb-t').click({ button: 'right' });
    await page.getByRole('menuitem', { name: 'Draw subdiagram', exact: true }).click();
  }
  log('subdiagram of', t.block.id, `"${t.block.title}" asked - waiting for Claude`);
  await page.waitForTimeout(1500);
  const d = await settle(id, 15);
  const sub = d.drawings.find(x => x.parentFlow === t.flow.id && x.parentBlock === t.block.id);
  if (sub) log('subdiagram', sub.flow.id, `"${sub.flow.title}":`, sub.flow.blocks.map(x => `${x.id} "${x.title}"${x.decision ? ' (decision)' : ''}`).join(', '));
  else if (dry && await page.locator(`[data-draw-error="${t.block.id}"]`).count()) log('subdiagram: the draw failed, as the stand-in makes it');
  else throw new Error('the subdiagram was not drawn');
}

/** The step's data flow: drawn on request when the step lacks one (D36); its fills run on their own once it is drawn. */
async function dataFlow(page: Page, id: string, t: Pick) {
  let d = await detail(id);
  const has = () => t.step.data || (d.views ?? []).some(v => v.step === t.step.id && v.view === 'data' && v.parentItem === null);
  if (!has()) {
    await openFlow(page, id, t);
    await page.locator('button[data-view=data]').click();
    await page.locator('form.view-draw-form button[type=submit]').click();
    log('data flow of', t.step.id, 'asked - waiting for Claude');
    await page.waitForTimeout(1500);
    d = await settle(id, 20);
    if (!has()) { if (dry) { log('data flow: the draw failed, as the stand-in makes it'); return; } throw new Error('the data flow was not drawn'); }
  }
  const flow = t.step.data ?? d.views?.find(v => v.step === t.step.id && v.view === 'data' && v.parentItem === null)?.id;
  log('data flow', flow, 'fills stored:', (d.dataFills ?? []).filter(f => f.flow === flow).length);
}

/** The thread's Claude answer after `asked`, once done (or failed). */
async function answerOf(id: string, thread: (t: Thread) => boolean, asked: string, maxMin = 15) {
  const until = Date.now() + maxMin * 60_000;
  for (;;) {
    const t = (await detail(id)).threads.find(thread);
    const i = t ? t.comments.findLastIndex(c => c.author.kind !== 'claude' && c.body.trim() === asked) : -1;
    const a = t && i >= 0 ? t.comments.slice(i + 1).find(c => c.author.kind === 'claude') : undefined;
    if (a?.run && a.run.status !== 'queued' && a.run.status !== 'working') return { thread: t!, answer: a };
    if (Date.now() > until) throw new Error(`no answer to "${asked}" after ${maxMin} minutes`);
    await new Promise(r => setTimeout(r, 3000));
  }
}
function report(what: string, a: Comment) {
  if (a.run?.status === 'error') { log(what, 'failed:', (a.run.error ?? '').split('\n')[0]); if (!dry) throw new Error(`${what}: Claude's answer failed`); return; }
  const link = a.body.match(/[\w./-]+\.\w+:\d+/);
  log(what, 'answered', link ? `(file:line link ${link[0]})` : '(NO file:line link)', '\n' + a.body);
}

/** Right-click on a box of the flow, Ask AI, the question, Ask Claude (D23): the thread opens at the box. */
async function askBox(page: Page, id: string, t: Pick) {
  const on = (th: Thread) => th.anchor.kind === 'block' && th.comments[0]?.body.trim() === WHY;
  if ((await detail(id)).threads.some(on)) { log('the box was asked already'); return; }
  await openFlow(page, id, t);
  await fbox(page, t.flow.id, t.box.id).locator('.fb-t').click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Ask AI', exact: true }).click();
  const overlay = stage(page).locator('cs-block-threads');
  await overlay.locator('.th-composer textarea').fill(WHY);
  await overlay.locator('button.th-ask').click();
  log('asked on box', t.box.id, `"${t.box.title}" - waiting for Claude`);
  const { thread, answer } = await answerOf(id, on, WHY);
  report(`box thread ${thread.id}`, answer);
}

/** Issue R1 from the comments chip's Issues, its thread in the code view, the question, Ask Claude. No reply, no Fix it. */
async function askR1(page: Page, id: string) {
  const r1 = (th: Thread) => th.comments[0]?.body.startsWith('**R1 —');
  const th = (await detail(id)).threads.find(r1);
  if (!th) throw new Error('no issue R1 in the kept session');
  if (th.comments.some(c => c.author.kind !== 'claude' && c.body.trim() === NEGATIVE)) { log('R1 was asked already'); return; }
  await page.goto(`${baseUrl}/s/${id}`);
  await page.locator('button.tb-comments').click({ timeout: 60_000 });
  await page.locator('.cmenu [data-filter="issues"]').click();
  await page.locator(`.cmenu .cmenu-row[data-id="${th.id}"]`).click();
  const box = page.locator(`cs-code-view cs-thread[data-thread="${th.id}"]`);
  await box.waitFor({ timeout: 15_000 });
  if (await box.locator('.th-collapsed').count()) await box.locator('.th-collapsed').click();
  await box.locator('textarea[aria-label="Reply"]').fill(NEGATIVE);
  await box.locator('button.th-ask').click();
  log('asked in R1', th.id, '- waiting for Claude');
  const { answer } = await answerOf(id, r1, NEGATIVE);
  report(`R1 thread ${th.id}`, answer);
}

async function main() {
  checkWorkOutsideGit(); setup();
  if (!resume) restore();
  const kept = JSON.parse(readFileSync(sessionsFile, 'utf8')) as { change: string } & Record<string, unknown>;
  const since = new Date().toISOString(), calls = existsSync(claudeLog) ? readFileSync(claudeLog, 'utf8').split('\n').length : 0;
  const app = await startProduct(dry ? 'none' : 'real');
  const browser = await chromium.launch({ channel: 'chrome' });
  let concept = resume;
  try {
    const page = await (await browser.newContext({ viewport, colorScheme: 'light' })).newPage();
    if (!concept) {
      concept = await startConcept(page);
      log('started', concept, '- waiting for Claude (minutes)');
      const s = await waitIdle(concept, 40);
      log('generated:', s.status, s.title);
      log('diff bases (none expected):', JSON.stringify((await detail(concept) as Detail & { diff: unknown }).diff).slice(0, 400));
    }
    if (!dry) { await settle(concept); await visitAll(page, concept); await settle(concept); }   // again on a resume: what is drawn is not asked twice
    if (until === 'visit') return;
    const target = dry && !resume ? kept.change : concept!;   // the stand-in makes no map: the clicks are tried on the kept session
    const t = pick(await detail(target));
    log('picked: step', t.step.id, `"${t.step.title}", flow ${t.flow.id} "${t.flow.title}", block ${t.block.id} "${t.block.title}", box ${t.box.id} "${t.box.title}"`);
    log('the flow\'s boxes:', t.flow.blocks.map(b => `${b.id} "${b.title}"${b.expandable ? ' (opens)' : ''}${b.sub ? ` (sub ${b.sub})` : ''}${b.decision ? ' (decision)' : ''}`).join(', '));
    await drawSub(page, target, t);
    await dataFlow(page, target, t);
    await askBox(page, target, t);
    await askR1(page, kept.change);
    await settle(target); await settle(kept.change);
  } finally { await browser.close(); await app.stop(); }
  if (dry) {
    const made = existsSync(claudeLog) ? readFileSync(claudeLog, 'utf8').split('\n').length - calls : 0;
    log(`dry run: ${made} calls reached the stand-in claude and failed; nothing was spent and nothing packed`);
    return;
  }
  if (until === 'visit') { log(`made ${concept}; go on with: node src/extra.ts --resume ${concept} [--step <id> --block <id> --box <id>]`); return; }
  const db = new DatabaseSync(join(home, 'sourcelegend.db'), { readOnly: true });
  const runs = db.prepare('select kind, ref, model, status from runs where started_at >= ? order by started_at').all(since) as { kind: string; ref: string | null; model: string; status: string }[];
  db.close();
  log(`${runs.length} Claude runs in this call:`, runs.map(r => `${r.kind} ${r.ref ?? ''} ${r.status}`).join('; '));
  pack();
  writeFileSync(sessionsFile, JSON.stringify({ ...kept, concept, changed: new Date().toISOString() }, null, 2) + '\n');
  log('stored; the clips concept and code-review can be recorded');
}

if (import.meta.main) await main();
