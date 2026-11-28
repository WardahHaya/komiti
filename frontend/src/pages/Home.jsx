import { formatEther } from "ethers";
import { useApp } from "../ctx.js";
import { useCircles } from "../lib/useCircles.js";
import { SYMBOL, fmtAmt } from "../lib/format.js";
import { Bloom, Hills } from "../components/art.jsx";
import { CircleRow, Icon, PageHead, Section, Stat } from "../components/ui.jsx";

const STEPS = [
  { icon: "lock", tone: "", t: "Lock a small deposit", d: "It comes back when the circle ends." },
  { icon: "coin", tone: "rose", t: "Everyone pays each round", d: "The contract holds the money, not a person." },
  { icon: "check", tone: "ink", t: "One member takes the pot", d: "Paid out automatically, in turn." },
];

export default function Home() {
  const { wallet } = useApp();
  return wallet ? <Dashboard /> : <Landing />;
}

// Signed out: the idea in one screen. How it works lives here and nowhere else.
function Landing() {
  return (
    <div className="view landing">
      <section className="hero">
        <div className="hero-copy">
          <h1>
            Save together.
            <br />
            Nobody holds the pot.
          </h1>
          <p className="lead">A kameti where a smart contract keeps the money and pays each member in turn.</p>
          <div className="cta">
            <a className="btn" href="#/circles">Explore circles</a>
          </div>
        </div>
        <div className="hero-art">
          <Hills className="hills" />
          <Bloom className="bloom" />
        </div>
      </section>

      <section className="how" aria-label="How it works">
        {STEPS.map((s) => (
          <div className="how-item glass" key={s.t}>
            <span className={`icon-bub ${s.tone}`}><Icon name={s.icon} /></span>
            <span>
              <b>{s.t}</b>
              <small>{s.d}</small>
            </span>
          </div>
        ))}
      </section>
    </div>
  );
}

// Signed in: your own status only. Balance and faucet live here and nowhere else;
// the full circle list lives on the Circles page.
function Dashboard() {
  const { wallet, bal, getTestTokens, version } = useApp();
  const data = useCircles(wallet.address, version);

  const mine = data.circles.filter((c) => c.mine);
  const payNow = mine.filter((c) => c.needsPay);
  const upNext = mine.filter((c) => c.needsPay || c.status === 1);
  const received = mine.filter((c) => c.status === 3 || (c.status === 2 && c.meIndex < c.round)).length;

  return (
    <div className="view">
      <PageHead title="Your overview" sub="Your money, and what needs you next." />
      <div className="view-body dash">
        <div className="g-b">
          <div className="balance">
            <span className="balance-label"><Icon name="wallet" size={16} /> Test balance</span>
            <div className="balance-amt">
              <b>{bal ? fmtAmt(bal.pusd) : "…"}</b>
              <span>{SYMBOL}</span>
            </div>
            <span className="balance-sub">
              Play money for this demo. Network fee balance: {bal ? Number(formatEther(bal.avax)).toFixed(3) : "…"} AVAX
            </span>
            <div className="balance-actions">
              <button className="btn light small" onClick={getTestTokens}>
                <Icon name="plus" size={16} /> Get test pUSD
              </button>
            </div>
          </div>
          <div className="stats">
            <Stat value={mine.length} label="Circles you're in" />
            <Stat value={payNow.length} label="Waiting for your payment" hot={payNow.length > 0} />
            <Stat value={received} label="Pots you've received" />
          </div>
        </div>

        <Section title="Up next" className="g-a panel">
          {data.loading && <div className="empty">Loading from the blockchain…</div>}
          {!data.loading && upNext.length === 0 && (
            <div className="empty">
              <span className="icon-bub"><Icon name="check" /></span>
              <b>You're all caught up</b>
              <span>Nothing needs you right now.</span>
              <a className="btn small" href="#/circles">Browse circles to join</a>
            </div>
          )}
          {upNext.map((c) => <CircleRow key={c.id} c={c} />)}
        </Section>
      </div>
    </div>
  );
}
