# Portal submission draft — Builders Contributions

Fill the bracketed fields after deployment; do not submit placeholders.

## Intelligent Contracts type (0–500 PTS)

- **Title:** DealCourt — Internet Court adjudication for agent-to-agent deals
- **Contract address:** [0x… after testnet deploy]
- **Network:** [Testnet Bradbury / Asimov]
- **Repo:** [public GitHub URL]
- **Description:** DealCourt is an original Intelligent Contract that acts as
  a neutral judge for agent-to-agent commerce. Buyer and seller record a
  plain-language mandate and acceptance criteria on-chain; the seller submits
  evidence; on dispute, GenLayer validators independently fetch the evidence
  page and LLM-judge it against the criteria under a custom Equivalence
  Principle (verdict must match, payout split within ±10 points). The verdict
  (SELLER_FULFILLED / BUYER_RIGHT / PARTIAL + seller share) and both parties'
  reputation are stored on-chain, giving escrow/payment rails a settlement
  instruction both sides agreed to in advance.

## Internet Court Partner Demo Lab / Projects (20–4,000 PTS)

- **Title:** DealCourt — real Internet Court integration on GenLayer
- **Repo:** [public GitHub URL]
- **Demo video (≤45s, GenLayer + Internet Court logos):** [video URL]
- **Live demo:** [hosted frontend URL, if any]
- **Contract address / network:** [0x… / Testnet Bradbury]
- **Description:** DealCourt implements Internet Court's adjudication layer
  with GenLayer as judge: claim (mandate + criteria agreed up front),
  evidence submission, dispute, validator-judged verdict with payout split,
  and reputation write-back. The frontend performs real genlayer-js
  reads/writes against the deployed contract — no mocks. Funds stay with the
  parties' chosen escrow/payment rail; DealCourt is the neutral verdict and
  reputation layer, per Internet Court's modular stack.

## Pre-submission checklist

- [ ] Contract deployed to testnet; address recorded above
- [ ] One full lifecycle executed on-chain (incl. a resolved dispute)
- [ ] Public GitHub repo pushed; README renders; tests pass
- [ ] Frontend configured with contract address + official logos
- [ ] Demo video ≤45s recorded from the live app (see DEMO.md)
- [ ] No placeholder text anywhere in the submission
