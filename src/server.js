#!/usr/bin/env node
/**
 * fallledger-api — HTTP wrapper around @ai-native-solutions/fallledger-sdk
 * Persists to $FALLLEDGER_STATE (default: ./fallledger.json)
 */
import express from 'express';
import { Ledger } from '@ai-native-solutions/fallledger-sdk';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const PORT       = Number(process.env.PORT || 8787);
const STATE_PATH = resolve(process.env.FALLLEDGER_STATE || './fallledger.json');

let ledger;
try {
  ledger = existsSync(STATE_PATH)
    ? Ledger.fromJSON(JSON.parse(readFileSync(STATE_PATH, 'utf8')))
    : new Ledger();
} catch (e) {
  console.error('load failed, starting fresh:', e.message);
  ledger = new Ledger();
}

function persist() {
  try { writeFileSync(STATE_PATH, JSON.stringify(ledger.toJSON(), null, 2)); }
  catch (e) { console.error('persist failed:', e.message); }
}

const app = express();
app.use(express.json({ limit: '2mb' }));

const wrap = (fn) => async (req, res) => {
  try { const out = await fn(req, res); if (!res.headersSent) res.json(out); }
  catch (e) { res.status(400).json({ error: e.message }); }
};

/* ---- meta ---- */
app.get('/health', (_req, res) => res.json({ ok: true, name: 'fallledger-api', version: '1.0.0' }));

/* ---- accounts ---- */
app.get('/accounts', wrap(() => ledger.accounts));
app.post('/accounts', wrap((req) => { const a = ledger.addAccount(req.body); persist(); return a; }));
app.get('/accounts/:id', wrap((req) => {
  const a = ledger.getAccount(req.params.id);
  if (!a) throw new Error('not found'); return a;
}));

/* ---- journals ---- */
app.get('/journals', wrap(() => ledger.journals));
app.post('/journals', wrap((req) => { const j = ledger.postJournal(req.body); persist(); return j; }));
app.post('/journals/:id/reverse', wrap((req) => { const r = ledger.reverseJournal(req.params.id); persist(); return r; }));
app.post('/journals/:id/void', wrap((req) => { const v = ledger.voidJournal(req.params.id); persist(); return v; }));

/* ---- periods ---- */
app.post('/periods/close', wrap((req) => { const p = ledger.closePeriod(req.body.closeDate); persist(); return p; }));

/* ---- reports ---- */
app.get('/reports/trial-balance',   wrap((req) => ledger.trialBalance(req.query.from, req.query.to)));
app.get('/reports/profit-and-loss', wrap((req) => ledger.profitAndLoss(req.query.from, req.query.to)));
app.get('/reports/balance-sheet',   wrap((req) => ledger.balanceSheet(req.query.at)));
app.get('/reports/cash-flow',       wrap((req) => ledger.cashFlow(req.query.from, req.query.to)));
app.get('/reports/vat-return',      wrap((req) => ledger.vatReturn(req.query.from, req.query.to)));

/* ---- exports ---- */
app.get('/exports/trial-balance.md', wrap((req, res) => {
  res.type('text/markdown').send(ledger.toMarkdown('Trial Balance', { from: req.query.from, to: req.query.to }));
}));
app.get('/exports/trial-balance.csv', wrap((req, res) => {
  res.type('text/csv').send(ledger.toCSV('Trial Balance', { from: req.query.from, to: req.query.to }));
}));

/* ---- state ---- */
app.get('/state', wrap(() => ledger.toJSON()));
app.put('/state', wrap((req) => { ledger = Ledger.fromJSON(req.body); persist(); return { ok: true }; }));

app.listen(PORT, () => {
  console.log(`fallledger-api on :${PORT}  · state at ${STATE_PATH}`);
});
