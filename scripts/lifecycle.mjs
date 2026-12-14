#!/usr/bin/env node
// Run one DealCourt lifecycle on studionet: agent wallet as buyer,
// ephemeral funded account as seller.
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

console.log("buyer", buyer.address, "seller", seller.address);
const fundHash = await buyerClient.sendTransaction({
  to: seller.address, value: 200000000000000000n,
});
await buyerClient.waitForTransactionReceipt({ hash: fundHash });
console.log("funded seller", fundHash);

await write(buyerClient, "create_deal", [
  seller.address,
  "Logo design for DealCourt demo",
  "Deliver a logo pack: SVG + PNG, dark and light variants, by the agreed date.",
  "Evidence URL must show the delivered logo files matching the mandate.",
  "100",
]);
const deals = await buyerClient.readContract({
  address: CONTRACT, functionName: "list_deals", args: [],
});
console.log("deals:", JSON.stringify(deals));
const last = deals[deals.length - 1];
const id = typeof last === "string" ? last : last.id;
await write(sellerClient, "accept_deal", [id]);
await write(sellerClient, "submit_evidence", [
  id,
  "https://example.com/dealcourt-logo-delivery",
  "Logo pack delivered: SVG and PNG, dark and light variants.",
]);
await write(buyerClient, "approve", [id]);
console.log("final deal:", JSON.stringify(await buyerClient.readContract({
  address: CONTRACT, functionName: "get_deal", args: [id],
})));
