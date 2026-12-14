// DealCourt frontend — real genlayer-js integration (no mocks).
// Set CONTRACT_ADDRESS after deploying contracts/deal_court.py.
import { createClient } from "genlayer-js";
import { testnetBradbury } from "genlayer-js/chains";

const CONTRACT_ADDRESS = "0x1c1e2Fb47d529db09416E3721a25384f304e7329"; // DealCourt on studionet, deployed 2026-12-14
const CHAIN = testnetBradbury;

const $ = (id) => document.getElementById(id);
const log = (msg) => { $("log").textContent += `${new Date().toLocaleTimeString()}  ${msg}\n`; };

let account = null;
const readClient = createClient({ chain: CHAIN });
const writeClient = () => createClient({ chain: CHAIN, account });

if (CONTRACT_ADDRESS) $("contractAddr").textContent = CONTRACT_ADDRESS;

async function connect() {
  if (!window.ethereum) { log("No browser wallet found — install MetaMask."); return; }
  const [addr] = await window.ethereum.request({ method: "eth_requestAccounts" });
  account = addr;
  $("wallet").textContent = addr;
  await writeClient().connect(); // switch wallet to the GenLayer network
  log(`Connected ${addr}`);
  await refresh();
}

async function write(functionName, args) {
  if (!CONTRACT_ADDRESS) throw new Error("Set CONTRACT_ADDRESS in app.js first");
  if (!account) throw new Error("Connect wallet first");
  const client = writeClient();
  const fees = await client.estimateTransactionFees({
    type: "write", contractAddress: CONTRACT_ADDRESS, functionName, args,
  }).catch(() => undefined); // older networks may not require a fee preset
  const hash = await client.writeContract({
    address: CONTRACT_ADDRESS, functionName, args, value: 0n,
    ...(fees ? { fees } : {}),
  });
  log(`${functionName} tx ${hash} — waiting for consensus…`);
  const receipt = await client.waitForTransactionReceipt({ hash });
  log(`${functionName} decided: ${receipt.status ?? "ok"}`);
  return receipt;
}

async function refresh() {
  if (!CONTRACT_ADDRESS) { log("Contract not configured yet."); return; }
  const deals = await readClient.readContract({
    address: CONTRACT_ADDRESS, functionName: "list_deals", args: [],
  });
  render(deals);
  log(`Loaded ${deals.length} deal(s)`);
}

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function render(deals) {
  $("deals").innerHTML = deals.length ? "" : '<p class="muted">No deals yet — open the first one above.</p>';
  for (const d of deals) {
    const el = document.createElement("div");
    el.className = "deal";
    const verdict = d.verdict
      ? `<p class="verdict ${d.verdict === "BUYER_RIGHT" ? "bad" : "ok"}">
           Verdict: ${esc(d.verdict)} — seller share ${d.seller_share_pct}%</p>
         <p class="muted">${esc(d.judge_reasoning)}</p>` : "";
    el.innerHTML = `
      <strong>${esc(d.title)}</strong> <span class="status">${esc(d.status)}</span>
      <p class="muted">${esc(d.id)} · buyer <code>${esc(d.buyer)}</code> ·
         seller <code>${esc(d.seller)}</code> · reward ${esc(d.reward)}</p>
      <p><b>Mandate:</b> ${esc(d.mandate)}<br/><b>Criteria:</b> ${esc(d.criteria)}</p>
      ${d.evidence_url ? `<p><b>Evidence:</b> <a href="${esc(d.evidence_url)}" target="_blank" rel="noreferrer">${esc(d.evidence_url)}</a><br/>${esc(d.evidence_summary)}</p>` : ""}
      ${d.dispute_reason ? `<p><b>Dispute:</b> ${esc(d.dispute_reason)}</p>` : ""}
      ${verdict}
      <div class="actions"></div>`;
    const actions = el.querySelector(".actions");
    const add = (label, fn) => {
      const b = document.createElement("button");
      b.textContent = label; b.className = "secondary";
      b.onclick = async () => { b.disabled = true;
        try { await fn(); await refresh(); }
        catch (e) { log(`Error: ${e.message}`); b.disabled = false; } };
      actions.appendChild(b);
    };
    if (d.status === "OPEN") add("Accept (seller)", () => write("accept_deal", [d.id]));
    if (d.status === "ACCEPTED") add("Submit evidence (seller)", async () => {
      const url = prompt("Evidence URL (public page the judge will fetch):");
      const summary = prompt("What does the evidence prove?");
      if (url && summary) await write("submit_evidence", [d.id, url, summary]);
    });
    if (d.status === "EVIDENCE_SUBMITTED") {
      add("Approve (buyer)", () => write("approve", [d.id]));
      add("Open dispute", async () => {
        const reason = prompt("Why does the evidence fail the criteria?");
        if (reason) await write("open_dispute", [d.id, reason]);
      });
    }
    if (d.status === "DISPUTED")
      add("⚖ Resolve — validators judge the evidence", () => write("resolve_dispute", [d.id]));
    $("deals").appendChild(el);
  }
}

$("connect").onclick = () => connect().catch((e) => log(`Error: ${e.message}`));
$("refresh").onclick = () => refresh().catch((e) => log(`Error: ${e.message}`));
$("create").onclick = async () => {
  try {
    await write("create_deal", [$("seller").value, $("title").value,
      $("mandate").value, $("criteria").value, $("reward").value]);
    await refresh();
  } catch (e) { log(`Error: ${e.message}`); }
};
