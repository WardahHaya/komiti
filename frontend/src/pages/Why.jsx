import { BRAND } from "../lib/brand.js";
import { Icon } from "../components/ui.jsx";

const Src = ({ href, children }) => (
  <a href={href} target="_blank" rel="noreferrer">{children}</a>
);

// Three panels, three rows each: the problem, the fix, the honest status.
export default function Why() {
  return (
    <div className="view">
      <div className="page-head">
        <div>
          <h1>Why {BRAND.product}?</h1>
          <p>Committees work. The weak spot is trusting one person with everyone's money.</p>
        </div>
      </div>

      <div className="view-body why">
        <section className="wcol" aria-label="The problem">
          <h2 className="wtitle">The problem</h2>
          <div className="wpanel dark-panel">
            <div className="wrow">
              <b className="wstat">25.7%</b>
              <span>
                In Pakistan, committees are the 2nd most common informal way to save.{" "}
                <Src href="https://documents1.worldbank.org/curated/en/358531468057878762/pdf/486720WP0Bring10Box338916B01PUBLIC1.pdf">World Bank</Src>
              </span>
            </div>
            <div className="wrow">
              <b className="wstat">Rs 420m</b>
              <span>
                Allegedly lost in one Karachi committee scheme.{" "}
                <Src href="https://www.dawn.com/news/1724659">Dawn</Src>
              </span>
            </div>
            <div className="wrow">
              <b className="wstat">Global</b>
              <span>
                The same idea has other names: tanda, susu, chit fund, stokvel.{" "}
                <Src href="https://wsccouncil.org/savings-clubs/roscas">WSCC</Src>{" · "}
                <Src href="https://doi.org/10.1016/j.wds.2023.100081">Review</Src>
              </span>
            </div>
          </div>
        </section>

        <section className="wcol" aria-label="The fix">
          <h2 className="wtitle">The fix</h2>
          <div className="wpanel">
            <div className="wrow">
              <span className="icon-bub">1</span>
              <span><b>The contract holds the money</b><small>No organizer. No admin key.</small></span>
            </div>
            <div className="wrow">
              <span className="icon-bub rose">2</span>
              <span><b>Every payment is public</b><small>Anyone can check it.</small></span>
            </div>
            <div className="wrow">
              <span className="icon-bub ink">3</span>
              <span><b>Skipped a payment? The deposit covers it</b><small>Whoever is next in line still gets the full pot.</small></span>
            </div>
          </div>
        </section>

        <section className="wcol" aria-label="Where we are">
          <h2 className="wtitle">Where we are</h2>
          <div className="wpanel">
            <div className="wrow">
              <span className="icon-bub"><Icon name="check" /></span>
              <span><b>Working today</b><small>Tested on Avalanche's test network with play money.</small></span>
            </div>
            <div className="wrow">
              <span className="icon-bub rose"><Icon name="info" /></span>
              <span>
                <b>Not yet</b>
                <small>
                  Real money needs approval from Pakistan's regulator{" "}
                  <Src href="https://profit.pakistantoday.com.pk/2026/04/27/pvara-makes-prior-approval-mandatory-for-all-virtual-asset-pilots-and-partnerships">(PVARA)</Src>
                  . We also want a security audit.
                </small>
              </span>
            </div>
            <div className="wrow">
              <span className="icon-bub ink"><Icon name="users" /></span>
              <span>
                <b>Others do this too</b>
                <small>
                  Like <Src href="https://www.dawn.com/news/1648752">Oraan</Src> and{" "}
                  <Src href="https://www.finextra.com/pressarticle/87180/blockchain-based-savings-community-app-crowned-in-finastras-hack-to-the-future">Bloinx</Src>. Ours has no one holding the pot.
                </small>
              </span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
