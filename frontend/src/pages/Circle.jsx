import { useCallback, useEffect, useState } from "react";
import { ADDR, addrUrl, readCircle } from "../lib/chain.js";
// (ADDR is still needed for token approvals below)
import { loadCircle } from "../lib/data.js";
import { STATUS, SYMBOL, fmtAmt, fmtDuration, fmtPeriod, short } from "../lib/format.js";
import { useApp } from "../ctx.js";
import Ring from "../components/Ring.jsx";
import { Avatar, Chip, Icon } from "../components/ui.jsx";

export default function CirclePage({ id }) {
  const { wallet, bal, now, version, connect, run, setToast } = useApp();
  const [c, setC] = useState(undefined); // undefined = loading, null = not found
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    () => loadCircle(readCircle, id).then((r) => { setC(r); setError(null); }).catch((e) => setError(e.shortMessage || e.message)),
    [id]
  );

  useEffect(() => {
    load();
    const t = setInterval(load, 6000);
    return () => clearInterval(t);
  }, [load, version]);

  if (error && c === undefined) return <p className="notice">Couldn't load this circle ({error}). Reload to try again.</p>;
  if (c === undefined) return <div className="glass empty">Loading circle #{id} from the blockchain…</div>;
  if (c === null) return <div className="glass empty"><b>Circle #{id} doesn't exist</b><a className="btn small" href="#/circles">See all circles</a></div>;

  const me = wallet?.address;
  const meIndex = me ? c.members.findIndex((m) => m.toLowerCase() === me.toLowerCase()) : -1;
  const isMember = meIndex >= 0;
  const pot = c.contribution * BigInt(c.size);
  const each = `${fmtAmt(c.contribution)} ${SYMBOL}`;

  const roundStart = c.startTime + c.round * c.period;
  const roundEnd = roundStart + c.period;
  const graceEnd = roundEnd + c.grace;
  const paidNow = c.status === 2 ? c.paid[c.round] || [] : [];
  const paidCount = paidNow.filter(Boolean).length;
  const allPaid = c.status === 2 && paidCount === c.size;
  const iPaid = isMember && !!paidNow[meIndex];
  const roundOpen = c.status === 2 && now >= roundStart;
  const canSettle = c.status === 2 && (allPaid || now >= graceEnd);
  const myDeposit = isMember ? c.deposits[meIndex] : 0n;
  const recipient = c.status === 2 ? c.members[c.round] : null;

  // run an action that first needs pUSD approval for `needed`
  async function withApproval(needed, label, send) {
    if (!wallet) return connect();
    if (bal && bal.pusd < needed) {
      return setToast({ kind: "error", text: `You need ${fmtAmt(needed)} ${SYMBOL}. Get test pUSD from the Home page first.` });
    }
    setBusy(true);
    try {
      const allowance = await wallet.token.allowance(wallet.address, ADDR.patronusCircle);
      if (allowance < needed) await run("Approve pUSD", () => wallet.token.approve(ADDR.patronusCircle, needed));
      await run(label, send);
      await load();
    } catch {
      /* run() already showed the message */
    } finally {
      setBusy(false);
    }
  }

  const act = (label, fn) => async () => {
    if (!wallet) return connect();
    setBusy(true);
    try {
      await run(label, () => fn(wallet.circle));
      await load();
    } catch {
      /* shown by run() */
    } finally {
      setBusy(false);
    }
  };

  // what the signed-in member can expect
  let turnText = "Connect to see your turn";
  if (!wallet) turnText = "Connect a wallet";
  else if (!isMember) turnText = "Join to get a seat";
  else if (c.status === 1) turnText = `Round ${meIndex + 1}`;
  else if (meIndex < c.round || c.status === 3) turnText = `Round ${meIndex + 1} ✓ received`;
  else if (meIndex === c.round) turnText = "This round";
  else turnText = `Round ${meIndex + 1}`;

  // ----- the one "what should I do now" card -----
  let panel;
  if (!wallet) {
    panel = (
      <>
        <h2>Connect to take part</h2>
        <p className="muted">You can look around without a wallet. A wallet is only needed to join or pay.</p>
        <button className="btn block" onClick={connect}>Connect wallet</button>
      </>
    );
  } else if (c.status === 1) {
    const left = c.size - c.members.length;
    panel = isMember ? (
      <>
        <h2>You're in. Waiting for {left} more</h2>
        <p className="muted">Share this page's link. The circle starts by itself when the last seat is taken.</p>
        <button className="btn glass block" disabled={busy} onClick={act("Leave circle", (k) => k.leave(id))}>Leave and get my deposit back</button>
      </>
    ) : (
      <>
        <h2>Join this circle</h2>
        <p className="muted">You lock a deposit of {fmtAmt(c.deposit)} {SYMBOL} now and get it back at the end. Then you pay {each} each round.</p>
        <button className="btn lime block" disabled={busy} onClick={() => withApproval(c.deposit, "Join circle", () => wallet.circle.join(id))}>
          Join · lock {fmtAmt(c.deposit)} {SYMBOL}
        </button>
      </>
    );
  } else if (c.status === 2) {
    const timer = !roundOpen
      ? `Round ${c.round + 1} opens in ${fmtDuration(roundStart - now)}`
      : allPaid
        ? "Everyone has paid"
        : now < roundEnd
          ? `Round ends in ${fmtDuration(roundEnd - now)}`
          : now < graceEnd
            ? `Grace time left: ${fmtDuration(graceEnd - now)}`
            : "Round time is over";
    panel = (
      <>
        <div className="row-item" style={{ padding: 0, justifyContent: "space-between" }}>
          <Chip tone="ok">{paidCount} of {c.size} paid this round</Chip>
        </div>
        <h2>{isMember ? (iPaid ? "You've paid this round" : roundOpen ? `Pay ${each}` : "Waiting for the round to open") : "You're watching this circle"}</h2>
        <p className="muted">
          <Icon name="clock" size={14} /> {timer}. Pot goes to seat {c.round + 1}
          {recipient && ` (${recipient.toLowerCase() === me?.toLowerCase() ? "you" : short(recipient)})`}.
        </p>
        {isMember && !iPaid && roundOpen && (
          <button className="btn lime block" disabled={busy} onClick={() => withApproval(c.contribution, "Pay round", () => wallet.circle.contribute(id))}>
            Pay {each}
          </button>
        )}
        {canSettle ? (
          <button className="btn block" disabled={busy} onClick={act("Pay out round", (k) => k.settleRound(id))}>
            Pay out the pot to seat {c.round + 1}
          </button>
        ) : (
          <small>Anyone can pay out the pot once everyone has paid, or when the round and grace time end.</small>
        )}
      </>
    );
  } else {
    panel = (
      <>
        <h2>This circle is finished</h2>
        <p className="muted">Every member has received the pot once.</p>
        {isMember && myDeposit > 0n && (
          <button className="btn lime block" disabled={busy} onClick={act("Claim deposit", (k) => k.claimDeposit(id))}>
            Claim my deposit · {fmtAmt(myDeposit)} {SYMBOL}
          </button>
        )}
        {isMember && myDeposit === 0n && <small>Your deposit has been settled.</small>}
      </>
    );
  }


  // ----- members -----
  const roundsShown = c.status === 1 ? 0 : c.paid.length;
  const settled = c.status === 3 ? c.size : c.round;

  return (
    <div className="view">
      <a className="back" href="#/circles"><Icon name="back" size={16} /> Circles</a>
      <div className="page-head">
        <h1>Circle #{c.id}</h1>
        <Chip tone={c.status === 3 ? "" : c.status === 1 ? "rose" : "ok"}>{STATUS[c.status]}</Chip>
      </div>

      <div className="detail view-body">
        {/* left: what to do now, then the circle at a glance */}
        <div className="col-l">
          <section className="action glass" aria-live="polite">{panel}</section>

          <section className="summary glass" aria-label="Circle summary">
            <div className="ring-cell"><Ring circle={c} meIndex={meIndex} /></div>
            <div className="kv-list">
              <div className="kv"><span>Pot each round</span><b>{fmtAmt(pot)} {SYMBOL}</b></div>
              <div className="kv"><span>Everyone pays</span><b>{each} / {fmtPeriod(c.period)}</b></div>
              <div className="kv"><span>Your turn to receive</span><b>{turnText}</b></div>
            </div>
          </section>
        </div>

        {/* right: who is in, then the rules */}
        <div className="col-r">
          <section className="panel members-panel" aria-label="Members">
            <div className="section-head"><h2>Members · {c.members.length} of {c.size}</h2></div>
            <div className="sec-body">
              {c.members.map((m, i) => (
                <div className="member glass" key={m}>
                  <Avatar tone={i === meIndex ? "me" : ""}>{i + 1}</Avatar>
                  <div className="who">
                    <b>{i === meIndex ? "You" : `Member ${i + 1}`}</b>
                    <small><a href={addrUrl(m)} target="_blank" rel="noreferrer">{short(m)}</a>
                      {c.missed[i] > 0 && <> · <span style={{ color: "#8a4a45", fontWeight: 700 }}>missed {c.missed[i]}</span></>}
                    </small>
                  </div>
                  {roundsShown > 0 && (
                    <div className="rounds">
                      {Array.from({ length: roundsShown }, (_, r) => {
                        const paid = c.paid[r][i];
                        const isSettled = r < settled;
                        const cls = paid ? "paid" : isSettled ? "missed" : "";
                        return (
                          <span key={r} className={`rd ${cls} ${i === r ? "pot" : ""}`} title={i === r ? "Receives the pot this round" : ""}>
                            R{r + 1} {paid ? "✓" : isSettled ? "missed" : "·"}
                            {i === r && " · gets the pot"}
                          </span>
                        );
                      })}
                      <span className="dep-note">Deposit left: {fmtAmt(c.deposits[i])} {SYMBOL}</span>
                    </div>
                  )}
                </div>
              ))}
              {Array.from({ length: c.size - c.members.length }, (_, k) => (
                <div className="member glass" key={`open${k}`} style={{ opacity: 0.7 }}>
                  <Avatar tone="rose">{c.members.length + k + 1}</Avatar>
                  <div className="who"><b>Open seat</b><small>Waiting for a member to join</small></div>
                </div>
              ))}
            </div>
          </section>

          <section className="terms glass" aria-label="Circle rules">
            <h3>Rules of this circle</h3>
            <div className="kv"><span>Security deposit</span><b>{fmtAmt(c.deposit)} {SYMBOL}</b></div>
            <div className="kv"><span>Payout order</span><b>Order of joining</b></div>
            <div className="kv"><span>If someone misses a round</span><b>Their deposit covers it</b></div>
          </section>
        </div>
      </div>
    </div>
  );
}
