// Copies ABIs + deployed addresses into the frontend so it never drifts from the contracts.
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const dep = JSON.parse(fs.readFileSync(path.join(root, "deployments", "fuji.json")));
const abi = (name) =>
  JSON.parse(fs.readFileSync(path.join(root, "artifacts", "contracts", `${name}.sol`, `${name}.json`))).abi;

const out = {
  chainId: dep.chainId,
  addresses: { testUSD: dep.testUSD, patronusCircle: dep.patronusCircle },
  abi: { testUSD: abi("TestUSD"), patronusCircle: abi("PatronusCircle") },
};

const dest = path.join(root, "frontend", "src", "contracts.json");
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.writeFileSync(dest, JSON.stringify(out, null, 2));
console.log("Wrote", dest);
