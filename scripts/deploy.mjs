#!/usr/bin/env node
// Deploy DealCourt to GenLayer testnet with genlayer-js 2.2.0.
//
// Usage (parent runs this with the agent wallet; key via env, never commit):
//   PRIVATE_KEY=0x... node scripts/deploy.mjs [testnetBradbury|testnetAsimov|studionet]
//
// Fund the deployer first: https://testnet-faucet.genlayer.foundation/
// (100 GEN per claim; the faucet is browser-only, claim manually.)
import { readFileSync } from "node:fs";
import { createClient, createAccount } from "genlayer-js";
import * as chains from "genlayer-js/chains";

const network = process.argv[2] ?? "testnetBradbury";
const chain = chains[network];
if (!chain) {
  console.error(`Unknown network ${network}. Try: ${Object.keys(chains).join(", ")}`);
  process.exit(1);
}
const keyPath =
  process.env.AGENT_WALLET_KEY_FILE ??
  new URL(
    "../../custom-connectors/custom.genlayer-portal/wallet/agent-wallet.key",
    import.meta.url,
  ).pathname;
const rawKey = readFileSync(keyPath, "utf8").trim();
const account = createAccount(rawKey.startsWith("0x") ? rawKey : `0x${rawKey}`);
const client = createClient({ chain, account });
const code = readFileSync(new URL("../contracts/deal_court.py", import.meta.url), "utf8");

console.log(`Deploying DealCourt to ${network} from ${account.address}…`);
let fees;
try {
  fees = await client.estimateTransactionFees({ type: "deploy", code, args: [] });
} catch {
  fees = undefined; // network without fee policy
}
const hash = await client.deployContract({
  code, args: [], ...(fees ? { fees } : {}),
});
console.log(`Deploy tx: ${hash}`);
const receipt = await client.waitForTransactionReceipt({ hash });
const address = receipt?.data?.contract_address ?? receipt?.contractAddress;
console.log(`Receipt status: ${receipt?.status}`);
console.log(`Contract address: ${address ?? "(read it from the explorer / receipt)"}`);
console.log("Next: put the address in frontend/app.js CONTRACT_ADDRESS, then run a full deal lifecycle for the demo.");
