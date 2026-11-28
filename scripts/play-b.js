// Plays "member B" for demos. Watches the live Fuji contract and:
//   - joins any OPEN circle created by CREATOR (and only those),
//   - pays its share each round as soon as the round opens.
// It never settles rounds, so the human in the browser can do that step on camera.
//
// usage: npx hardhat run scripts/play-b.js --network fuji
//        CREATOR=0x... MINUTES=30 npx hardhat run scripts/play-b.js --network fuji
const fs = require("fs");
const path = require("path");
const { ethers } = require("hardhat");

const CREATOR = (process.env.CREATOR || "0x72D61351337B888A9BD2D871c101317Ae4AC92d8").toLowerCase();
const MINUTES = Number(process.env.MINUTES || 30);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(new Date().toLocaleTimeString(), ...a);

async function main() {
  const dep = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "deployments", "fuji.json")));
  const { memberB } = JSON.parse(fs.readFileSync(path.join(__dirname, "..", ".demo-wallets.json")));
  const b = new ethers.Wallet(memberB, ethers.provider);
  const token = await ethers.getContractAt("TestUSD", dep.testUSD, b);
  const circle = await ethers.getContractAt("PatronusCircle", dep.patronusCircle, b);

  log(`Member B: ${b.address}`);
  log(`Only joining circles created by ${CREATOR}`);
  log(`AVAX: ${ethers.formatEther(await ethers.provider.getBalance(b.address))}  pUSD: ${ethers.formatUnits(await token.balanceOf(b.address), 6)}`);

  const ensureAllowance = async (needed) => {
    if ((await token.allowance(b.address, dep.patronusCircle)) < needed) {
      await (await token.approve(dep.patronusCircle, ethers.MaxUint256)).wait();
    }
  };
  const ensureFunds = async (needed) => {
    if ((await token.balanceOf(b.address)) < needed) {
      log("topping up pUSD from faucet");
      await (await token.faucet()).wait();
    }
  };

  const until = Date.now() + MINUTES * 60_000;
  const seen = new Set();
  while (Date.now() < until) {
    try {
      const count = Number(await circle.circleCount());
      for (let id = Math.max(1, count - 5); id <= count; id++) {
        const c = await circle.getCircle(id);
        if (c.creator.toLowerCase() !== CREATOR) continue;
        const status = Number(c.status);
        const isMember = await circle.isMember(id, b.address);

        if (status === 1 && !isMember) {
          await ensureFunds(c.deposit);
          await ensureAllowance(c.deposit);
          const tx = await circle.join(id);
          await tx.wait();
          log(`joined circle #${id}  ${tx.hash}`);
        } else if (status === 2 && isMember) {
          const r = Number(c.round);
          const opensAt = Number(c.startTime) + r * Number(c.period);
          const now = (await ethers.provider.getBlock("latest")).timestamp;
          const key = `${id}:${r}`;
          if (now >= opensAt && !seen.has(key) && !(await circle.hasPaid(id, r, b.address))) {
            await ensureFunds(c.contribution);
            await ensureAllowance(c.contribution);
            const tx = await circle.contribute(id);
            await tx.wait();
            seen.add(key);
            log(`paid round ${r + 1} of circle #${id}  ${tx.hash}`);
          }
        }
      }
    } catch (e) {
      log("retrying after error:", e.shortMessage || e.message);
    }
    await sleep(4000);
  }
  log("time limit reached, stopping.");
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
