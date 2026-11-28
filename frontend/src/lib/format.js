import { formatUnits } from "ethers";

export const DECIMALS = 6;
export const SYMBOL = "pUSD";

export const short = (addr) => (addr ? `${addr.slice(0, 6)}…${addr.slice(-4)}` : "");

export function fmtAmt(v) {
  const n = Number(formatUnits(v ?? 0n, DECIMALS));
  return n.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

export function fmtDuration(totalSeconds) {
  let s = Math.max(0, Math.floor(totalSeconds));
  const d = Math.floor(s / 86400);
  s -= d * 86400;
  const h = Math.floor(s / 3600);
  s -= h * 3600;
  const m = Math.floor(s / 60);
  s -= m * 60;
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export function fmtPeriod(seconds) {
  const n = Number(seconds);
  if (n === 60) return "1 minute";
  if (n % 2592000 === 0) return n === 2592000 ? "month" : `${n / 2592000} months`;
  if (n % 604800 === 0) return n === 604800 ? "week" : `${n / 604800} weeks`;
  if (n % 86400 === 0) return n === 86400 ? "day" : `${n / 86400} days`;
  return fmtDuration(n);
}

export const STATUS = { 1: "Filling up", 2: "In progress", 3: "Finished" };

const ERRORS = {
  BadParams: "Those settings aren't allowed. Check the numbers and try again.",
  WrongStatus: "That action isn't available at this stage of the circle.",
  AlreadyMember: "You are already in this circle.",
  NotMember: "Only members of this circle can do that.",
  CircleFull: "This circle is already full.",
  RoundNotOpen: "This round hasn't opened yet. Try again when the timer ends.",
  AlreadyPaid: "You already paid for this round.",
  NotSettleable: "Not yet. Everyone must pay, or the round and its grace time must end.",
  NothingToClaim: "There's no deposit left to claim.",
  FaucetCooldown: "The faucet gives pUSD once per hour. Try again a bit later.",
};

export function friendlyError(e) {
  if (e?.code === "ACTION_REJECTED" || e?.info?.error?.code === 4001) return "You cancelled the request in your wallet.";
  if (e?.code === -32002) return "A request is already waiting in your wallet. Open the Core extension and approve or reject it.";
  if (e?.code === "INSUFFICIENT_FUNDS") return "Not enough AVAX in your wallet to pay the network fee.";
  const name = e?.revert?.name;
  if (name && ERRORS[name]) return ERRORS[name];
  return e?.shortMessage || e?.message || "Something went wrong.";
}
