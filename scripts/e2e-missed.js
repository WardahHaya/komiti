// Proof run on Fuji: member B misses round 1 and the deposit covers it,
// so the receiver (member A) is still paid the full pot.
const fs = require("fs");
const path = require("path");
const { ethers } = require("hardhat");

const U = (n) => BigInt(n) * 1_000_000n;
const EXPLORER = "https://explorer-test.avax.network/c-chain/tx/";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const dep = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "deployments", "fuji.json")));
  const { memberB } = JSON.parse(fs.readFileSync(path.join(__dirname, "..", ".demo-wallets.json")));
  const [a] = await ethers.getSigners();
  const b = new ethers.Wallet(memberB, ethers.provider);

  const token = await ethers.getContractAt("TestUSD", dep.testUSD, a);
  const circle = await ethers.getContractAt("PatronusCircle", dep.patronusCircle, a);
  const tokenB = token.connect(b);
  const circleB = circle.connect(b);

  const step = async (label, p) => {
    const tx = await p;
    await tx.wait();
    console.log(`${label.padEnd(30)} ${EXPLORER}${tx.hash}`);
  };
  const waitUntil = async (ts, why) => {
    const now = (await ethers.provider.getBlock("latest")).timestamp;
    if (now <= ts) {
      console.log(`waiting ${ts - now + 2}s: ${why}`);
      await sleep((ts - now + 2) * 1000);
    }
  };

  for (const [t, who] of [[token, a], [tokenB, b]]) {
    if ((await t.balanceOf(who.address)) < U(100)) await step("faucet", t.faucet());
    if ((await t.allowance(who.address, dep.patronusCircle)) < U(100)) await step("approve", t.approve(dep.patronusCircle, ethers.MaxUint256));
  }

  await step("createCircle (A)", circle.createCircle(dep.testUSD, U(10), 1, 2, 60, 0));
  const id = await circle.circleCount();
  console.log(`-> circle #${id}`);
  await step("join (B)", circleB.join(id));

  // round 1: only A pays; B misses
  await step("contribute r1 (A only)", circle.contribute(id));
  const c = await circle.getCircle(id);
  await waitUntil(Number(c.startTime) + Number(c.period) + Number(c.grace), "round 1 must end before a miss can be covered");
  const balBefore = await token.balanceOf(a.address);
  await step("settleRound r1", circle.settleRound(id));
  const gained = (await token.balanceOf(a.address)) - balBefore;
  console.log(`A received ${ethers.formatUnits(gained, 6)} pUSD (full pot is 20)`);
  console.log(`B deposit left: ${ethers.formatUnits(await circle.depositOf(id, b.address), 6)} (was 10), B missed: ${await circle.missedCount(id, b.address)}`);

  // round 2: both pay
  await waitUntil(Number(c.startTime) + Number(c.period), "round 2 opens");
  await step("contribute r2 (A)", circle.contribute(id));
  await step("contribute r2 (B)", circleB.contribute(id));
  await step("settleRound r2", circle.settleRound(id));
  await step("claimDeposit (A)", circle.claimDeposit(id));
  // B's deposit was used to cover the missed round, so there is nothing left to claim
  if ((await circle.depositOf(id, b.address)) > 0n) await step("claimDeposit (B)", circleB.claimDeposit(id));
  else console.log("B has no deposit left to claim (it covered the missed round)");
  console.log(`DONE. View: circle #${id}`);
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
