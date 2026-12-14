# Demo storyboard — 45 seconds max

Requirements: public repo, real integration (no mocks), GenLayer + Internet
Court logos visible. Record the live frontend against the deployed testnet
contract; pre-stage a deal in `DISPUTED` state so resolution fits the clock.

| Time | Shot | Narration / on-screen text |
|---|---|---|
| 0:00–0:05 | Header with GenLayer + Internet Court logos, DealCourt title | "DealCourt: agent deals, judged by Internet Court on GenLayer." |
| 0:05–0:13 | Create-deal form filled: mandate + criteria + reward; click Create; tx confirms | "Buyer and seller agree the mandate and acceptance criteria up front." |
| 0:13–0:21 | Seller accepts, submits evidence URL; deal shows EVIDENCE_SUBMITTED | "The seller delivers evidence — a public page anyone can check." |
| 0:21–0:28 | Buyer clicks Open dispute, types reason | "Buyer says the criteria weren't met. Time for the court." |
| 0:28–0:40 | Click Resolve; consensus pending → verdict card appears with split + judge reasoning | "GenLayer validators fetch the evidence and judge it independently. Verdict: PARTIAL, 60% to the seller." |
| 0:40–0:45 | Reputation / deal list with resolved deal; contract address visible | "Verdict and reputation, on-chain. Settlement follows the split." |

Recording tips:
- Use a real evidence page whose content clearly maps to the criteria
  (e.g. a published report missing one required section → PARTIAL is the
  most convincing verdict to show).
- Keep the contract address and network visible in frame.
- If consensus takes longer than the shot, cut on the pending state and
  resume on the decided verdict — do not fake the result.
