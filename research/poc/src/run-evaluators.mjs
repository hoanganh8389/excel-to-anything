// Run every engine on every fixture (3 runs each, median time), compare with the gold labels, write out/evaluators.{json,md}.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const ENGINES = ['cache', 'formualizer', 'formualizer+inspect', 'ironcalc', 'hyperformula', 'fast-formula-parser'];
const FIXTURES = ['quotation', 'stale-cache', 'inventory', 'messy-report', 'hard', 'large', 'crosswriter'];
const RUNS = Number(process.env.RUNS ?? 3);
const dir = new URL('../', import.meta.url);
const gold = (f) => JSON.parse(readFileSync(new URL(`fixtures/${f}.gold.json`, dir), 'utf8'));
const same = (a, b) => typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)) : a === b;
const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

const results = [];
for (const fixture of FIXTURES) {
  const g = gold(fixture);
  const poisoned = fixture === 'stale-cache' ? JSON.parse(execFileSync(process.execPath, ['--no-warnings', 'src/eval-one.mjs', 'cache', fixture], { cwd: dir, encoding: 'utf8' })).values : null;
  for (const engine of ENGINES) {
    const runs = [];
    let last;
    for (let i = 0; i < RUNS; i++) {
      try {
        last = JSON.parse(execFileSync(process.execPath, ['--no-warnings', 'src/eval-one.mjs', engine, fixture], { cwd: dir, encoding: 'utf8', timeout: 300000, maxBuffer: 64 << 20 }));
        runs.push(last);
      } catch (e) { last = { error: (e.stderr || e.message).toString().split('\n').find((l) => l.trim()) }; break; }
    }
    if (!runs.length) { results.push({ engine, fixture, error: last.error }); console.log(`${engine} ${fixture}: ERROR ${last.error}`); continue; }
    const cells = Object.entries(g.cells).map(([ref, want]) => {
      const got = last.values[ref];
      return { ref, want, got, ok: same(got, want), stale: poisoned ? same(got, poisoned[ref]) && !same(want, poisoned[ref]) : false };
    });
    const r = {
      engine, fixture,
      checked: cells.length, passed: cells.filter((c) => c.ok).length,
      staleReturned: cells.filter((c) => c.stale).length,
      failures: cells.filter((c) => !c.ok).map(({ ref, want, got }) => ({ ref, want, got })),
      loadMs: median(runs.map((x) => x.loadMs)), evalMs: median(runs.map((x) => x.evalMs)), rssMB: median(runs.map((x) => x.rssMB)),
      extra: fixture === 'hard' ? { circularB1: last.values['Calc!B1'], circularB2: last.values['Calc!B2'], externalB3: last.values['Calc!B3'] } : undefined,
      notes: last.notes,
    };
    results.push(r);
    console.log(`${engine.padEnd(20)} ${fixture.padEnd(13)} ${r.passed}/${r.checked}  load ${r.loadMs}ms eval ${r.evalMs}ms rss +${r.rssMB}MB${r.staleReturned ? `  STALE ${r.staleReturned}` : ''}`);
  }
}

mkdirSync(new URL('out/', dir), { recursive: true });
writeFileSync(new URL('out/evaluators.json', dir), JSON.stringify({ node: process.version, runs: RUNS, results }, null, 2) + '\n');
const md = ['| Engine | ' + FIXTURES.join(' | ') + ' | Total |', '| --- |' + FIXTURES.map(() => ' --- |').join('') + ' --- |'];
for (const e of ENGINES) {
  const rs = FIXTURES.map((f) => results.find((r) => r.engine === e && r.fixture === f));
  const tot = rs.reduce((a, r) => [a[0] + (r?.passed ?? 0), a[1] + (r?.checked ?? 0)], [0, 0]);
  md.push(`| ${e} | ` + rs.map((r) => (r?.error ? 'error' : `${r.passed}/${r.checked}`)).join(' | ') + ` | ${tot[0]}/${tot[1]} |`);
}
writeFileSync(new URL('out/evaluators.md', dir), md.join('\n') + '\n');
console.log('\n' + md.join('\n'));
