import { useApp } from "../ctx.js";
import { useCircles } from "../lib/useCircles.js";
import { CircleCard, PageHead } from "../components/ui.jsx";

const TABS = [
  ["all", "All"],
  ["mine", "Mine"],
  ["open", "Open to join"],
];

export default function Circles({ filter }) {
  const { wallet, connect, version } = useApp();
  const data = useCircles(wallet?.address, version);
  const tab = TABS.some(([k]) => k === filter) ? filter : "all";

  let list = data.circles;
  if (tab === "mine") list = list.filter((c) => c.mine);
  if (tab === "open") list = list.filter((c) => c.status === 1 && !c.mine);

  return (
    <div className="view">
      <PageHead title="Circles" sub={data.loading ? "Reading from the contract…" : `${data.count} on Avalanche Fuji, read live from the contract.`} />
      <div className="seg" role="tablist" aria-label="Filter circles" style={{ marginBottom: 14 }}>
        {TABS.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => (window.location.hash = k === "all" ? "#/circles" : `#/circles/${k}`)}>
            {label}
          </button>
        ))}
      </div>

      {data.error && <div className="notice">Couldn't reach the network ({data.error}). Check your connection and reload.</div>}
      {tab === "mine" && !wallet && (
        <div className="glass empty">
          <b>Connect your wallet to see your circles</b>
          <button className="btn small" onClick={connect}>Connect wallet</button>
        </div>
      )}
      {!data.loading && !data.error && list.length === 0 && (tab !== "mine" || wallet) && (
        <div className="glass empty">
          <b>{tab === "open" ? "No circles are filling up right now" : tab === "mine" ? "You're not in any circle yet" : "No circles yet"}</b>
          <span>Use <b>Start</b> in the menu to create one.</span>
        </div>
      )}
      <div className="cgrid">
        {data.loading && <div className="glass empty">Loading from the blockchain…</div>}
        {list.map((c) => <CircleCard key={c.id} c={c} />)}
      </div>
    </div>
  );
}
