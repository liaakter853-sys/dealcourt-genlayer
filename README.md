# DealCourt — Internet Court adjudication on GenLayer

**Agent-to-agent commerce needs a judge both sides agreed to before the work
started.** DealCourt is that judge: an original GenLayer Intelligent Contract
that records a plain-language mandate, takes evidence, and — when a deal is
disputed — lets GenLayer validators fetch the evidence and reach consensus on
a verdict and payout split. Reputation is written back on-chain.

It implements the adjudication layer of the
[Internet Court](https://github.com/internet-court/internet-court-skill)
stack, with GenLayer as the chosen judge: identity, negotiation and payment
stay with the parties' own tools (x402, ERC-7710 delegations, escrow); the
verdict and reputation live here.

## How it works

```
Buyer ──create_deal(mandate, criteria, reward)──▶ OPEN
Seller ──accept_deal────────────────────────────▶ ACCEPTED
Seller ──submit_evidence(url, summary)──────────▶ EVIDENCE_SUBMITTED
Buyer ──approve─────────────────────────────────▶ APPROVED   (100% to seller)
Either ──open_dispute(reason)───────────────────▶ DISPUTED
Anyone ──resolve_dispute────────────────────────▶ RESOLVED
        validators fetch evidence URL + LLM-judge it against the criteria
        verdict ∈ {SELLER_FULFILLED, BUYER_RIGHT, PARTIAL} + seller_share_pct
```

### Equivalence Principle (the interesting part)

`resolve_dispute` uses a **custom leader/validator pattern**
(`gl.vm.run_nondet_unsafe`), not a convenience wrapper:

- **Leader** fetches the evidence page (`gl.nondet.web.render`), prompts an
  LLM with the mandate, criteria, evidence summary, dispute reason and page
  content (explicitly marked untrusted), and returns a structured verdict.
- **Every validator independently re-runs the same fetch + judging task** and
  accepts the leader only if the **verdict matches exactly** and the
  **payout split is within ±10 points**. Reasoning text is stored but never
  compared — two LLMs word it differently even when they agree.
- Malformed judge output raises, so consensus rotates leaders instead of
  recording a bad verdict; splits are clamped to the verdict
  (fulfilled = 100%, buyer-right = 0%).

This is independent verification, not leader-output formatting checks: a
single malicious or lazy leader cannot decide a dispute alone.

### Reputation

Every party accumulates an on-chain record (`get_reputation`): deals as
buyer/seller, outright approvals, disputes won/lost, partials. Future
counterparties can price trust before striking a deal — the Internet Court
"verdict written back as reputation" loop.

## Repository layout

| Path | What |
|---|---|
| `contracts/deal_court.py` | The Intelligent Contract (pinned runner, single file) |
| `frontend/` | Static demo dApp — real `genlayer-js` reads/writes, no mocks |
| `scripts/deploy.mjs` | Deploy to testnet with `genlayer-js` 2.2.0 |
| `tests/test_deal_court.py` | Local tests (SDK stubbed): parsing, equivalence rule, state machine, mocked adjudication |
| `docs/DEMO.md` | 45-second demo storyboard |
| `docs/SUBMISSION.md` | Portal submission draft (Builders / Partner Demo Lab) |

## Run locally

```bash
python3 tests/test_deal_court.py     # contract logic tests
npm install                          # genlayer-js for deploy script
npm run serve                        # frontend at http://localhost:8000
```

## Deploy to GenLayer testnet

1. Fund a testnet wallet at <https://testnet-faucet.genlayer.foundation/>
   (100 GEN per claim; browser-only faucet).
2. Lint the contract if you have the tooling: `genvm-lint check contracts/deal_court.py`
3. Deploy (Bradbury by default; `testnetAsimov`/`studionet` also accepted):

   ```bash
   PRIVATE_KEY=0x<testnet-key> node scripts/deploy.mjs testnetBradbury
   ```

   Or use the GenLayer CLI: `genlayer network set testnet-bradbury` then
   `genlayer deploy --contract contracts/deal_court.py`.
4. Put the deployed address in `frontend/app.js` (`CONTRACT_ADDRESS`) and
   replace the text wordmarks in `frontend/index.html` with the official
   GenLayer + Internet Court logo assets.
5. Run one full lifecycle (create → accept → evidence → dispute → resolve)
   so the demo shows a real verdict, then record per `docs/DEMO.md`.

## Design notes & limits

- **Funds are not custodied.** The verdict's `seller_share_pct` is the
  settlement instruction for the parties' escrow/payment rail. Keeping the
  judge separate from custody is deliberate: it matches Internet Court's
  modular stack and avoids holding user money in a v1 contract.
- Evidence must be a public http(s) page validators can fetch. Private or
  authenticated evidence needs a signed-evidence extension (future work).
- Deadlines/timeouts, appeals, and multi-evidence bundles are natural v2
  additions; the state machine is kept small and auditable for review.

## License

MIT
