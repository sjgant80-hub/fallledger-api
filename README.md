# @ai-native-solutions/fallledger-api

HTTP REST wrapper around [`fallledger-sdk`](https://github.com/sjgant80-hub/fallledger-sdk) — sovereign double-entry general ledger over Express.

## Run

```bash
npm install
npm start
# fallledger-api on :8787
```

Or via Docker:

```bash
docker compose up -d
```

State is persisted to `$FALLLEDGER_STATE` (default `./fallledger.json`).

## Endpoints

### Meta
```bash
curl http://localhost:8787/health
```

### Accounts
```bash
curl http://localhost:8787/accounts
curl -X POST http://localhost:8787/accounts \
  -H 'content-type: application/json' \
  -d '{"code":"4020","name":"Consulting","category":"revenue"}'
```

### Post a balanced journal
```bash
curl -X POST http://localhost:8787/journals \
  -H 'content-type: application/json' \
  -d '{
    "date":"2026-07-09",
    "ref":"INV-001",
    "narrative":"Consulting for Acme",
    "lines":[
      {"accountId":"A1100","debit":1200},
      {"accountId":"A4000","credit":1000},
      {"accountId":"A2200","credit":200}
    ]
  }'
```

### Reports
```bash
curl "http://localhost:8787/reports/trial-balance"
curl "http://localhost:8787/reports/profit-and-loss?from=2026-01-01&to=2026-12-31"
curl "http://localhost:8787/reports/balance-sheet?at=2026-12-31"
curl "http://localhost:8787/reports/cash-flow?from=2026-01-01&to=2026-12-31"
curl "http://localhost:8787/reports/vat-return?from=2026-04-01&to=2026-06-30"
```

### Exports
```bash
curl "http://localhost:8787/exports/trial-balance.md"  > trial.md
curl "http://localhost:8787/exports/trial-balance.csv" > trial.csv
```

### State
```bash
curl http://localhost:8787/state       > snapshot.json
curl -X PUT http://localhost:8787/state \
  -H 'content-type: application/json' \
  --data-binary @snapshot.json
```

## License

MIT — AI Native Solutions
