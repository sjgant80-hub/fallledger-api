// smoke test — starts server, hits endpoints, exits
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';

const proc = spawn(process.execPath, ['src/server.js'], {
  env: { ...process.env, PORT: '18787', FALLLEDGER_STATE: './smoke-state.json' },
  stdio: ['ignore', 'inherit', 'inherit']
});

async function wait(ms) { return new Promise(r => setTimeout(r, ms)); }
async function j(path, opts = {}) {
  const r = await fetch('http://127.0.0.1:18787' + path, {
    headers: { 'content-type': 'application/json' }, ...opts,
    body: opts.body ? JSON.stringify(opts.body) : undefined
  });
  return { status: r.status, body: await r.json() };
}

try {
  await wait(400);
  const h = await j('/health');       assert.equal(h.body.ok, true);
  const a = await j('/accounts');     assert.ok(a.body.length >= 37);
  const p = await j('/journals', { method:'POST', body:{
    date:'2026-07-09', ref:'INV-1',
    lines:[{accountId:'A1010',debit:500},{accountId:'A4000',credit:500}]
  }});
  assert.equal(p.status, 200);
  const tb = await j('/reports/trial-balance');
  assert.equal(tb.body.balanced, true);
  console.log('OK · API smoke passed');
} catch (e) {
  console.error('FAIL:', e.message);
  process.exitCode = 1;
} finally {
  proc.kill();
}
