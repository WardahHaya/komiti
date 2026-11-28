const fs = require("fs");
const path = require("path");
const { ethers, network } = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log(`Network:  ${network.name}`);
  console.log(`Deployer: ${deployer.address}`);

  const balance = await ethers.provider.getBalance(deployer.address);
  console.log(`Balance:  ${ethers.formatEther(balance)} AVAX`);
  if (balance === 0n) {
    throw new Error("Deployer has no AVAX. Get test AVAX from the Fuji faucet first.");
  }

  const token = await (await ethers.getContractFactory("TestUSD")).deploy();
  await token.waitForDeployment();
  const circle = await (await ethers.getContractFactory("PatronusCircle")).deploy();
  await circle.waitForDeployment();

  const out = {
    network: network.name,
    chainId: Number((await ethers.provider.getNetwork()).chainId),
    testUSD: await token.getAddress(),
    patronusCircle: await circle.getAddress(),
    deployedAt: new Date().toISOString(),
  };
  console.log(out);

  const file = path.join(__dirname, "..", "deployments", `${network.name}.json`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(out, null, 2));
  console.log(`Saved ${file}`);

  if (network.name === "fuji") {
    const base = "https://explorer-test.avax.network/c-chain/address/";
    console.log(`TestUSD:        ${base}${out.testUSD}`);
    console.log(`PatronusCircle: ${base}${out.patronusCircle}`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
