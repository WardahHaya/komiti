import { useState } from "react";
import { parseUnits } from "ethers";
import { ADDR } from "../lib/chain.js";
import { DECIMALS, SYMBOL, fmtAmt } from "../lib/format.js";
import { useApp } from "../ctx.js";
import { PageHead } from "../components/ui.jsx";
import Ring from "../components/Ring.jsx";

// round length presets: [label, period seconds, grace seconds]
const PERIODS = {
  demo: ["1 minute (demo)", 60, 30],
  week: ["Weekly", 604800, 86400],
  month: ["Monthly", 2592000, 259200],
};
const AMOUNTS = ["50", "100", "500", "1000"];
const SIZES = [3, 5, 10];
const MAX_AMOUNT = 2n ** 128n - 1n; // the contract stores amounts as uint128

export default function Create() {
  const { wallet, connect, run, setToast, bal } = useApp();
  const [amount, setAmount] = useState("100");
  const [size, setSize] = useState(5);
  const [multiple, setMultiple] = useState(2);
  const [period, setPeriod] = useState("demo");
  const [busy, setBusy] = useState(false);

  const contribution = (() => {
    try {
      return parseUnits(amount || "0", DECIMALS);
    } catch {
      return 0n;
    }
  })();
  const sizeN = Math.min(20, Math.max(2, Number(size) || 2));
  const multN = Math.min(sizeN, Math.max(1, Number(multiple) || 1));
  const deposit = contribution * BigInt(multN);
  const pot = contribution * BigInt(sizeN);
  const [, periodSec, graceSec] = PERIODS[period];
  const amountError = !/^\d*\.?\d*$/.test(amount.trim()) || contribution === 0n
    ? "Enter an amount above zero, with at most 6 decimals."
    : contribution * 20n > MAX_AMOUNT
      ? "That amount is too large."
      : null;
  const valid = !amountError;

  async function submit(e) {
    e.preventDefault();
    if (!wallet) return connect();
    if (!valid) return setToast({ kind: "error", text: amountError });
    if (bal && bal.pusd < deposit) {
      return setToast({ kind: "error", text: `You need ${fmtAmt(deposit)} ${SYMBOL} for the deposit. Get test pUSD from the Home page first.` });
    }
    setBusy(true);
    try {
      const allowance = await wallet.token.allowance(wallet.address, ADDR.patronusCircle);
      if (allowance < deposit) await run("Approve deposit", () => wallet.token.approve(ADDR.patronusCircle, deposit));
      const receipt = await run("Create circle", () =>
        wallet.circle.createCircle(ADDR.testUSD, contribution, multN, sizeN, periodSec, graceSec)
      );
      const created = receipt.logs
        .map((l) => {
          try {
            return wallet.circle.interface.parseLog(l);
          } catch {
            return null;
          }
        })
        .find((l) => l?.name === "CircleCreated");
      window.location.hash = created ? `#/circle/${created.args.id}` : "#/circles";
    } catch {
      /* run() already showed the error */
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="view">
      <PageHead title="Start a circle" sub="You take seat 1. Share the circle's link so friends can join." />

      <div className="view-body create">
        <form className="form glass" onSubmit={submit}>
          <div className="fgrid">
            <div className="field">
              <label htmlFor="amt">Each member pays per round ({SYMBOL})</label>
              <input id="amt" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} aria-invalid={!valid} />
              <div className="seg" aria-label="Quick amounts">
                {AMOUNTS.map((a) => (
                  <button type="button" key={a} className={amount === a ? "on" : ""} onClick={() => setAmount(a)}>{a}</button>
                ))}
              </div>
            </div>

            <div className="field">
              <span className="lbl">Number of members (2 to 20)</span>
              <div className="seg">
                {SIZES.map((n) => (
                  <button type="button" key={n} className={sizeN === n ? "on" : ""} onClick={() => setSize(n)}>{n}</button>
                ))}
                <input aria-label="Custom number of members" type="number" min="2" max="20" value={size} onChange={(e) => setSize(e.target.value)} />
              </div>
              <small>One round per member.</small>
            </div>

            <div className="field">
              <span className="lbl">Round length</span>
              <div className="seg">
                {Object.entries(PERIODS).map(([k, [label]]) => (
                  <button type="button" key={k} className={period === k ? "on" : ""} onClick={() => setPeriod(k)}>{label}</button>
                ))}
              </div>
            </div>

            <div className="field">
              <span className="lbl">Security deposit</span>
              <div className="seg">
                {[1, 2, 3].map((n) => (
                  <button type="button" key={n} className={multN === n ? "on" : ""} disabled={n > sizeN} onClick={() => setMultiple(n)}>{n}× a round</button>
                ))}
              </div>
              <small>Covers a missed payment. 2× or more is safer.</small>
            </div>
          </div>

          <button className="btn lime block" disabled={busy || (wallet && !valid)}>
            {!wallet ? "Connect wallet to continue" : busy ? "Working…" : "Create circle"}
          </button>
        </form>

        <aside className="preview glass" aria-live="polite">
          <div>
            <h3>What you're creating</h3>
            <div className="kv-list" style={{ marginTop: 12 }}>
              <div className="kv"><span>Pot each round</span><b>{fmtAmt(pot)} {SYMBOL}</b></div>
              <div className="kv"><span>You lock now</span><b>{fmtAmt(deposit)} {SYMBOL}</b></div>
            </div>
          </div>
          <div className="preview-ring">
            <Ring circle={{ size: sizeN, members: [wallet?.address || "you"], round: 0, status: 1, paid: [] }} meIndex={0} />
          </div>
          <div className="timeline">
            <div className="tl"><i>1</i> You take seat 1 and receive the first pot</div>
            <div className="tl"><i>2</i> Each new member takes the next seat</div>
            <div className="tl"><i>…</i> The circle starts when every seat is filled</div>
            <div className="tl"><i>✓</i> After round {sizeN}, deposits are returned</div>
          </div>
        </aside>
      </div>
    </div>
  );
}
