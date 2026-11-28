// End-to-end check against the DEPLOYED contracts on Fuji.
// Runs a complete 2-member, 2-round circle: create, join, contribute, settle, claim.
const fs = require("fs");
const path = require("path");
const { ethers } = require("hardhat");

const U = (n) => BigInt(n) * 1_000_000n;
const EXPLORER = "https://explorer-test.avax.network/c-chain/tx/";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const dep = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "deployments", "fuji.json")));
  const [a] = await ethers.getSigners();

  // second member: a throwaway wallet kept in a gitignored file for later demos
  const file = path.join(__dirname, "..", ".demo-wallets.json");
  let bKey;
  if (fs.existsSync(file)) bKey = JSON.parse(fs.readFileSync(file)).memberB;
  else {
    bKey = ethers.Wallet.createRandom().privateKey;
    fs.writeFileSync(file, JSON.stringify({ memberB: bKey }, null, 2));
  }
  const b = new ethers.Wallet(bKey, ethers.provider);

  const token = await ethers.getContractAt("TestUSD", dep.testUSD, a);
  const circle = await ethers.getContractAt("PatronusCircle", dep.patronusCircle, a);
  const tokenB = token.connect(b);
  const circleB = circle.connect(b);

  const step = async (label, txPromise) => {
    const tx = await txPromise;
    await tx.wait();
    console.log(`${label.padEnd(28)} ${EXPLORER}${tx.hash}`);
    return tx;
  };

  console.log(`Member A: ${a.address}\nMember B: ${b.address}`);

  if ((await ethers.provider.getBalance(b.address)) < ethers.parseEther("0.02")) {
    await step("fund member B (0.03 AVAX)", a.sendTransaction({ to: b.address, value: ethers.parseEther("0.03") }));
  }

  for (const [name, t, who] of [["A", token, a], ["B", tokenB, b]]) {
    if ((await t.balanceOf(who.address)) < U(100)) await step(`faucet pUSD (${name})`, t.faucet());
    await step(`approve (${name})`, t.approve(dep.patronusCircle, ethers.MaxUint256));
  }

  const created = await step(
    "createCircle",
    circle.createCircle(dep.testUSD, U(10), 1, 2, 60, 0) // 10 pUSD, deposit 1x, 2 members, 60s rounds
  );
  const id = await circle.circleCount();
  console.log(`-> circle #${id}`);
  await step("join (B)", circleB.join(id));

  for (let round = 0; round < 2; round++) {
    const opensAt = Number(await circle.roundStart(id, round));
    const now = (await ethers.provider.getBlock("latest")).timestamp;
    if (now < opensAt) {
      console.log(`waiting ${opensAt - now + 2}s for round ${round + 1} to open...`);
      await sleep((opensAt - now + 2) * 1000);
    }
    await step(`contribute r${round + 1} (A)`, circle.contribute(id));
    await step(`contribute r${round + 1} (B)`, circleB.contribute(id));
    await step(`settleRound r${round + 1}`, circle.settleRound(id));
  }

  const info = await circle.getCircle(id);
  console.log("final status (3 = Completed):", info.status.toString());

  await step("claimDeposit (A)", circle.claimDeposit(id));
  await step("claimDeposit (B)", circleB.claimDeposit(id));

  console.log("pUSD left in contract for this circle should be 0:",
    (await token.balanceOf(dep.patronusCircle)).toString());
  void created;
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
