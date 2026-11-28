import { BrowserProvider, Contract, JsonRpcProvider, Network } from "ethers";
import deployed from "../contracts.json";

export const FUJI = {
  chainId: 43113,
  hex: "0xa869",
  rpc: "https://api.avax-test.network/ext/bc/C/rpc",
  explorer: "https://build.avax.network/explorer/fuji/c-chain",
};

export const ADDR = deployed.addresses;
export const ABI = deployed.abi;

const net = Network.from(FUJI.chainId);
export const readProvider = new JsonRpcProvider(FUJI.rpc, net, { staticNetwork: net });

export const readCircle = new Contract(ADDR.patronusCircle, ABI.patronusCircle, readProvider);
export const readToken = new Contract(ADDR.testUSD, ABI.testUSD, readProvider);

// Avalanche moved its official explorer into Builder Hub. The old explorer-test.avax.network
// address redirects there, so we link to the final page directly for addresses.
export const EXPLORER_HOME = "https://build.avax.network/explorer/fuji/c-chain";
export const txUrl = (hash) => `${FUJI.explorer}/tx/${hash}`;
export const addrUrl = (a) => `${EXPLORER_HOME}/address/${a}`;

export const hasWallet = () => typeof window !== "undefined" && !!window.ethereum;

async function switchToFuji(eth) {
  try {
    await eth.request({ method: "wallet_switchEthereumChain", params: [{ chainId: FUJI.hex }] });
  } catch (e) {
    const code = e?.code ?? e?.data?.originalError?.code;
    if (code !== 4902 && code !== -32603) throw e;
    await eth.request({
      method: "wallet_addEthereumChain",
      params: [
        {
          chainId: FUJI.hex,
          chainName: "Avalanche Fuji C-Chain",
          nativeCurrency: { name: "Avalanche", symbol: "AVAX", decimals: 18 },
          rpcUrls: [FUJI.rpc],
          blockExplorerUrls: [FUJI.explorer],
        },
      ],
    });
  }
}

export async function connectWallet() {
  const eth = window.ethereum;
  if (!eth) throw new Error("No wallet found. Install Core wallet (core.app) or MetaMask, then reload.");
  await eth.request({ method: "eth_requestAccounts" });
  await switchToFuji(eth);
  // "any" lets the provider follow a network switch instead of throwing "network changed"
  const provider = new BrowserProvider(eth, "any");
  const { chainId } = await provider.getNetwork();
  if (Number(chainId) !== FUJI.chainId) {
    throw new Error("Your wallet is not on Avalanche Fuji. Switch the network to Fuji (testnet) in Core and try again.");
  }
  const signer = await provider.getSigner();
  const address = await signer.getAddress();
  return {
    address,
    circle: new Contract(ADDR.patronusCircle, ABI.patronusCircle, signer),
    token: new Contract(ADDR.testUSD, ABI.testUSD, signer),
  };
}
