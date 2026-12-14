# DealCourt deploy fix (2026-12-14)

Failed deploy: studionet tx
`0x5c39973b7f94fb2fcdff0518a4802e3d435d2174e4944bec87edc3ce2334265e`
(FINISHED_WITH_ERROR, leader `contract_error`, exit_code 1, no contract).

## Root cause (high confidence)

`__init__` read `gl.message.sender_account`. That attribute does not exist
in the pinned py-genlayer SDK — the message context exposes
`gl.message.sender_address` (docs.genlayer.com Messages page; SDK
reference `MessageType(contract_address, sender_address, origin_address,
value, chain_id)`; also confirmed by grepping the SDK bundle that
genvm-linter downloaded for the pinned runner: zero hits for
`sender_account`). So construction raised `AttributeError` on the leader,
which matches a deploy-time `contract_error` with no contract created.
The same wrong attribute was in `_sender()`, so every write would have
failed too. The local test stub mirrored the wrong name, which is why
tests passed while the chain rejected it.

The `Depends` runner hash
(`py-genlayer:1jb45aa8ynh2a9c9xn3b7qqh8sm5q93hwfp7jqmwsfhh8jpz09h6`)
is current and proven on studionet; it was not changed. genvm-lint notes
a newer runner exists (I200, informational only).

## Changes

`contracts/deal_court.py`:
- `gl.message.sender_account` → `gl.message.sender_address` (2 places).
- `owner: Address` → `owner: str`, set from `str(sender_address)`
  (matches the str party keys used everywhere else).
- Inlined the nested `judge()` into `leader_fn`; `validator_fn` re-runs
  `leader_fn`. Fixes lint E010 (nondet calls not reachable from the
  equivalence block through the extra indirection).
- `gl.nondet.exec_prompt(prompt, response_format="json")` per current
  docs; `parse_verdict` still accepts dict or string.
- `_check_text` staticmethod → module-level `check_text()`
  (fixes lint E022: methods must take `self` first).
- `get_reputation` view no longer mutates storage via `_rep()`; unknown
  parties return zeros read-only.

`tests/test_deal_court.py`: stub renamed to `sender_address`;
`exec_prompt` stub accepts `response_format="json"` and returns a dict.

Lifecycle, verdicts, equivalence rule (±10 split tolerance, reasoning
not compared) and reputation logic are unchanged.

## Verification (local only — not deployed)

- `python3 tests/test_deal_court.py` → `all tests passed`
- `genvm-linter 0.11.0` (pip, venv): before fix
  `lint ok:false` (E010 ×2, E022), `validate ok:true`;
  after fix:
  `{"ok":true,"lint":{"ok":true,"passed":3},"validate":{"ok":true,
  "contract":"DealCourt","methods":11,"view_methods":4,
  "write_methods":7,"ctor_params":0}}` (only I200 newer-runner note).
- `genvm-lint schema` extracts all 11 methods cleanly.

## Redeploy (parent runs; key from agent wallet file, never in chat)

```bash
cd ~/workspace/genlayer-builders
node scripts/deploy.mjs studionet
```

Then verify: receipt status not FINISHED_WITH_ERROR, contract address
present, `deal_count` view returns 0, and run one lifecycle
(create → accept → evidence → dispute → resolve) before submission.
