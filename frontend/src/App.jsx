import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Ctx } from "./ctx.js";
import { ADDR, addrUrl, connectWallet, hasWallet, readProvider, readToken, txUrl } from "./lib/chain.js";
import { friendlyError } from "./lib/format.js";
import { BRAND } from "./lib/brand.js";
import { Icon } from "./components/ui.jsx";
import Home from "./pages/Home.jsx";
import Circles from "./pages/Circles.jsx";
import Create from "./pages/Create.jsx";
import CirclePage from "./pages/Circle.jsx";
import Why from "./pages/Why.jsx";

function useHash() {
  const [hash, setHash] = useState(window.location.hash || "#/");
  useEffect(() => {
    const on = () => {
      setHash(window.location.hash || "#/");
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return hash;
}

function Logo() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="18" fill="#101713" />
      <circle cx="32" cy="32" r="16" fill="none" stroke="#f6f3e8" strokeWidth="5" strokeDasharray="84 17" strokeLinecap="round" />
      <circle cx="32" cy="32" r="5" fill="#8fb02a" />
    </svg>
  );
}

// Order follows the visitor's journey: land, look at live circles, start your own, then read the case.
const LINKS = [
  ["home", "#/", "Home", "home"],
  ["circles", "#/circles", "Circles", "users"],
  ["new", "#/new", "Start", "plus"],
  ["why", "#/why", "Why", "book"],
];
const NAV_LABEL = { home: "Home", circles: "Circles", new: "Start a circle", why: `Why ${BRAND.product}` };

export default function App() {
  const hash = useHash();
  const [wallet, setWallet] = useState(null);
  const [bal, setBal] = useState(null);
  const [toast, setToast] = useState(null);
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  const [version, setVersion] = useState(0); // bump so pages reload their data

  useEffect(() => {
    const t = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(t);
  }, []);

  // Desktop fills the window: scale the whole interface up on roomy screens (never down),
  // limited by whichever of width or height is tighter, so nothing is cut off.
  useEffect(() => {
    const fit = () => {
      const z = Math.min(window.innerWidth / 1366, window.innerHeight / 800, 1.35);
      document.documentElement.style.setProperty("--app-zoom", String(Math.max(1, +z.toFixed(3))));
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  // success messages clear themselves; errors stay until dismissed
  useEffect(() => {
    if (toast?.kind !== "ok") return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  const refreshBalances = useCallback(async (address) => {
    if (!address) return setBal(null);
    try {
      const [pusd, avax] = await Promise.all([readToken.balanceOf(address), readProvider.getBalance(address)]);
      setBal({ pusd, avax });
    } catch {
      /* balances are a convenience; ignore RPC hiccups */
    }
  }, []);

  // One connect at a time. Switching network makes the wallet fire events that would
  // otherwise trigger another connect, so ignore echoes for a moment after finishing.
  const connecting = useRef(false);
  const connect = useCallback(
    async (opts) => {
      const silent = opts?.silent === true; // (button clicks pass an event object, not opts)
      if (connecting.current) return;
      connecting.current = true;
      try {
        const w = await connectWallet();
        setWallet(w);
        refreshBalances(w.address);
      } catch (e) {
        if (!silent) setToast({ kind: "error", text: friendlyError(e) });
      } finally {
        setTimeout(() => (connecting.current = false), 1500);
      }
    },
    [refreshBalances]
  );

  // restore an already-approved wallet without a popup, and follow account/network changes
  useEffect(() => {
    if (!hasWallet()) return;
    const eth = window.ethereum;
    const sync = () =>
      eth
        .request({ method: "eth_accounts" })
        .then((a) => (a?.length ? connect({ silent: true }) : setWallet(null)))
        .catch(() => {});
    sync();
    eth.on?.("accountsChanged", sync);
    eth.on?.("chainChanged", sync);
    return () => {
      eth.removeListener?.("accountsChanged", sync);
      eth.removeListener?.("chainChanged", sync);
    };
  }, [connect]);

  // run one transaction with friendly status messages
  const run = useCallback(
    async (label, send) => {
      setToast({ kind: "pending", text: `${label}: confirm in your wallet…` });
      try {
        const tx = await send();
        setToast({ kind: "pending", text: `${label}: waiting for the network…`, hash: tx.hash });
        const receipt = await tx.wait();
        setToast({ kind: "ok", text: `${label}: done`, hash: tx.hash });
        setVersion((v) => v + 1);
        refreshBalances(wallet?.address);
        return receipt;
      } catch (e) {
        setToast({ kind: "error", text: friendlyError(e) });
        throw e;
      }
    },
    [refreshBalances, wallet]
  );

  const getTestTokens = useCallback(async () => {
    if (!wallet) return connect();
    await run("Get test pUSD", () => wallet.token.faucet()).catch(() => {});
  }, [run, wallet, connect]);

  const value = useMemo(
    () => ({ wallet, bal, now, version, connect, run, setToast, refreshBalances, getTestTokens }),
    [wallet, bal, now, version, connect, run, refreshBalances, getTestTokens]
  );

  const route = hash.replace(/^#/, "") || "/";
  const circleMatch = route.match(/^\/circle\/(\d+)/);
  let page = <Home />;
  let tab = "home";
  if (route.startsWith("/new")) {
    page = <Create />;
    tab = "new";
  } else if (route.startsWith("/why") || route.startsWith("/learn") || route.startsWith("/about")) {
    page = <Why />;
    tab = "why";
  } else if (circleMatch) {
    page = <CirclePage id={Number(circleMatch[1])} key={circleMatch[1]} />;
    tab = "circles";
  } else if (route.startsWith("/circles")) {
    page = <Circles filter={route.split("/")[2] || "all"} />;
    tab = "circles";
  }

  return (
    <Ctx.Provider value={value}>
      <div className="app">
        <header className="topbar">
          <div className="shell">
            <div className="topbar-in glass">
              <a className="brand" href="#/" title={`${BRAND.product} by ${BRAND.company}`}>
                <Logo />
                <span className="brand-name">{BRAND.product}<small>by {BRAND.company}</small></span>
              </a>
              <nav className="nav" aria-label="Main">
                {LINKS.map(([k, href]) => (
                  <a key={k} href={href} className={tab === k ? "on" : ""} aria-current={tab === k ? "page" : undefined}>
                    {NAV_LABEL[k]}
                  </a>
                ))}
              </nav>
              <span className="spacer" />
              <span className="meta">
                <a
                  className="chip glass contract"
                  href={addrUrl(ADDR.patronusCircle)}
                  target="_blank"
                  rel="noreferrer"
                  title="The smart contract holds everyone's money and follows the rules. Click to read it on Avalanche's public explorer."
                >
                  Smart contract <Icon name="link" size={13} />
                </a>
                <span className="testnet-tag" title="This demo runs on Avalanche's test network with play money.">Test mode<span className="tt-long"> · play money</span></span>
              </span>
              {wallet ? (
                <span className="wallet-btn" title={`Your wallet: ${wallet.address}`}>
                  <span className="dot" /> Wallet<span className="wl-long"> connected</span>
                </span>
              ) : (
                <button className="btn small" onClick={connect}>Connect wallet</button>
              )}
            </div>
          </div>
        </header>

        <main className="page">
          <div className="shell">{page}</div>
        </main>

        <nav className="bottomnav glass" aria-label="Main">
          {LINKS.map(([k, href, label, icon]) => (
            <a key={k} href={href} className={tab === k ? "on" : ""} aria-current={tab === k ? "page" : undefined}>
              <Icon name={icon} size={20} />
              {label}
            </a>
          ))}
        </nav>
      </div>

      {toast && (
        <div className={`toast ${toast.kind === "error" ? "error" : ""}`} role="status" aria-live="polite">
          <span>{toast.text}</span>
          {toast.hash && (
            <a href={txUrl(toast.hash)} target="_blank" rel="noreferrer">View</a>
          )}
          <button onClick={() => setToast(null)} aria-label="Dismiss">×</button>
        </div>
      )}
    </Ctx.Provider>
  );
}
