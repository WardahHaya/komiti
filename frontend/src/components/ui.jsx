import { STATUS, SYMBOL, fmtAmt, fmtPeriod, short } from "../lib/format.js";
import Ring from "./Ring.jsx";

const PATHS = {
  home: <path d="M3 11 12 3l9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  users: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c.6-3.6 3.3-5.5 6.5-5.5s5.9 1.9 6.5 5.5" />
      <path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18.5 14.7c1.9.7 3.2 2.4 3.5 5.3" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  book: (
    <>
      <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H20v14H5.5A1.5 1.5 0 0 0 4 19.5z" />
      <path d="M4 19.5A1.5 1.5 0 0 0 5.5 21H20" />
    </>
  ),
  wallet: (
    <>
      <rect x="3" y="6" width="18" height="14" rx="3" />
      <path d="M3 10h18M16 15h2" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  chevron: <path d="m9 5 7 7-7 7" />,
  back: <path d="m15 5-7 7 7 7" />,
  lock: (
    <>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
  coin: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v10M9.6 9.6c0-1 1-1.7 2.4-1.7s2.4.7 2.4 1.7-1 1.5-2.4 1.8-2.4.8-2.4 1.8 1 1.7 2.4 1.7 2.4-.7 2.4-1.7" />
    </>
  ),
  link: <path d="M10 14 20 4M14 4h6v6M20 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h5" />,
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6M12 7.5h.01" />
    </>
  ),
};

export function Icon({ name, size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}

export const Chip = ({ tone = "", children }) => <span className={`chip ${tone}`}>{children}</span>;
export const Avatar = ({ tone = "", children }) => <span className={`avatar ${tone}`}>{children}</span>;

export function Stat({ value, label, hot }) {
  return (
    <div className={`stat glass ${hot ? "hot" : ""}`}>
      <b>{value}</b>
      <small>{label}</small>
    </div>
  );
}

export function PageHead({ title, sub, right }) {
  return (
    <header className="page-head">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {right}
    </header>
  );
}

export function Section({ title, link, className = "", children }) {
  return (
    <section className={`sec ${className}`}>
      <div className="section-head">
        <h2>{title}</h2>
        {link && <a href={link.href}>{link.label}</a>}
      </div>
      <div className="sec-body">{children}</div>
    </section>
  );
}

// big card for the Circles page: progress ring, the two numbers that matter, who started it
export function CircleCard({ c }) {
  return (
    <a className="ccard glass" href={`#/circle/${c.id}`}>
      <div className="ccard-top">
        <span className="t"><Avatar tone={c.status === 3 ? "ink" : c.status === 1 ? "rose" : ""}>#{c.id}</Avatar> Circle #{c.id}</span>
        <span className="row-right">
          {c.needsPay && <Chip tone="hot">Pay now</Chip>}
          {c.mine && !c.needsPay && <Chip tone="ok">You're in</Chip>}
          <Chip tone={c.status === 3 ? "" : c.status === 1 ? "rose" : "ok"}>{STATUS[c.status]}</Chip>
        </span>
      </div>
      <div className="ccard-ring"><Ring circle={c} meIndex={c.meIndex} /></div>
      <div className="ccard-stats">
        <div><small>Pot each round</small><b>{fmtAmt(c.contribution * BigInt(c.size))} {SYMBOL}</b></div>
        <div><small>Each pays</small><b>{fmtAmt(c.contribution)} / {fmtPeriod(c.period)}</b></div>
      </div>
      <div className="ccard-foot">
        <span>Started by {short(c.creator)}</span>
        <span className="go">Open <Icon name="chevron" size={16} /></span>
      </div>
    </a>
  );
}

// one consistent row for compact lists (Home)
export function CircleRow({ c }) {
  const each = `${fmtAmt(c.contribution)} ${SYMBOL}`;
  const sub =
    c.status === 1
      ? `${c.members.length} of ${c.size} joined · ${each} every ${fmtPeriod(c.period)}`
      : c.status === 2
        ? `Round ${c.round + 1} of ${c.size} · ${each} every ${fmtPeriod(c.period)}`
        : `Completed · ${c.size} members · ${fmtAmt(c.contribution * BigInt(c.size))} ${SYMBOL} pot`;
  return (
    <a className="row-item glass" href={`#/circle/${c.id}`}>
      <Avatar tone={c.status === 3 ? "ink" : c.status === 1 ? "rose" : ""}>#{c.id}</Avatar>
      <span className="grow">
        <b>Circle #{c.id}</b>
        <small>{sub}</small>
      </span>
      <span className="row-right">
        {c.needsPay && <Chip tone="hot">Pay now</Chip>}
        {c.mine && !c.needsPay && <Chip tone="ok">You're in</Chip>}
        {!c.needsPay && <Chip tone={c.status === 3 ? "" : c.status === 1 ? "rose" : "ok"}>{STATUS[c.status]}</Chip>}
      </span>
      <Icon name="chevron" size={18} />
    </a>
  );
}
