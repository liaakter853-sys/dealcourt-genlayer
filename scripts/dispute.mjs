#!/usr/bin/env node
// Run a disputed DealCourt lifecycle on studionet (AI-judged verdict).
import { readFileSync } from "node:fs";
import { createClient, createAccount, generatePrivateKey } from "genlayer-js";
import { studionet } from "genlayer-js/chains";

const CONTRACT = "0x1c1e2Fb47d529db09416E3721a25384f304e7329";
const keyPath = new URL(
  "../../custom-connectors/custom.genlayer-portal/wallet/agent-wallet.key",
  import.meta.url,
).pathname;
const raw = readFileSync(keyPath, "utf8").trim();
const buyer = createAccount(raw.startsWith("0x") ? raw : `0x${raw}`);
const seller = createAccount(generatePrivateKey());
const buyerClient = createClient({ chain: studionet, account: buyer });
const sellerClient = createClient({ chain: studionet, account: seller });

async function write(client, functionName, args) {
  let fees;
  try {
    fees = await client.estimateTransactionFees({
      type: "write", contractAddress: CONTRACT, functionName, args,
    });
  } catch { fees = undefined; }
  const hash = await client.writeContract({
    address: CONTRACT, functionName, args, value: 0n,
    ...(fees ? { fees } : {}),
  });
  const receipt = await client.waitForTransactionReceipt({ hash });
  console.log(functionName, hash, "status", receipt?.status);
  return receipt;
}

const fundHash = await buyerClient.sendTransaction({
  to: seller.address, value: 200000000000000000n,
});
await buyerClient.waitForTransactionReceipt({ hash: fundHash });

await write(buyerClient, "create_deal", [
  seller.address,
  "Research brief on GenLayer Intelligent Contracts",
  "Deliver a public research brief explaining Intelligent Contracts, the Equivalence Principle, and AI validators, with sources.",
  "Evidence URL must be a public page that actually covers Intelligent Contracts and the Equivalence Principle.",
  "50",
]);
const deals = await buyerClient.readContract({
  address: CONTRACT, functionName: "list_deals", args: [],
});
const id = deals[deals.length - 1].id;
console.log("deal", id);
await write(sellerClient, "accept_deal", [id]);
await write(sellerClient, "submit_evidence", [
  id,
  "https://docs.genlayer.com/developers/intelligent-contracts/introduction",
  "Delivered brief covering Intelligent Contracts and the Equivalence Principle with sources.",
]);
await write(buyerClient, "open_dispute", [
  id,
  "Buyer claims the brief is generic documentation, not an original research brief.",
]);
await write(buyerClient, "resolve_dispute", [id]);
console.log("final deal:", JSON.stringify(await buyerClient.readContract({
  address: CONTRACT, functionName: "get_deal", args: [id],
}), null, 2));
