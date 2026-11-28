# Komiti

**Savings circles without the organizer.**
*A product by Team Patronus.*

Komiti is a rotating savings circle (a *committee*, called *kameti* in Pakistan, *tanda*, *susu* or *chit fund* elsewhere) where a smart contract on Avalanche holds the money and pays each member in turn. No person holds the pot, so no one can run off with it.

> **Status: testnet prototype.** It runs on the Avalanche Fuji test network with a play-money token. It has **not been audited** and must **not** be used with real money.
> Built for the GDGoC GIKI BASECAMP 2026 hackathon, Payments & Fintech track.

**Live site:** https://wardahhaya.github.io/komiti/

**Documents:** [technical report (PDF)](docs/Komiti-technical-report.pdf) · [slides (PPTX)](docs/Komiti-slides.pptx) / [PDF](docs/Komiti-slides.pdf)

![Circle #3 on Fuji: a missed payment covered by the deposit](docs/screens/circle.png)

---

## Contents

1. [The problem](#the-problem)
2. [The solution](#the-solution)
3. [Live proof on Avalanche Fuji](#live-proof-on-avalanche-fuji)
4. [Tech stack](#tech-stack)
5. [How it is built](#how-it-is-built)
6. [Setup](#setup)
7. [Using the app](#using-the-app)
8. [Project structure](#project-structure)
9. [Security and known limits](#security-and-known-limits)
10. [Roadmap](#roadmap)
11. [Sources](#sources)
12. [License](#license)
13. [Contact](#contact)

---

## The problem

A committee works like this: ten people each pay Rs 10,000 every month, and one person takes the whole Rs 100,000, until everyone has had a turn. It is a way to save and borrow without a bank.

It runs on trust, and the weak point is **whoever holds the money**.

- In Pakistan, committees are the [second most common informal way to save (25.7%)](https://documents1.worldbank.org/curated/en/358531468057878762/pdf/486720WP0Bring10Box338916B01PUBLIC1.pdf), according to a World Bank report. Other surveys give different numbers.
- Dawn reported that depositors in a Karachi ballot-committee scheme [allegedly lost about Rs 420 million](https://www.dawn.com/news/1724659), with no written records kept. This is older reporting, and I did not find the outcome of the case.
- The same model exists worldwide under other names, such as tanda, susu, chit fund and stokvel ([WSCC](https://wsccouncil.org/savings-clubs/roscas), [scoping review](https://doi.org/10.1016/j.wds.2023.100081)).

## The solution

Komiti replaces the organizer with a smart contract. The rules are the same for everyone and can be read by anyone.

**How a circle works**

1. **Start or join a circle.** Each member locks a security deposit.
2. **When the last seat is filled, the circle starts by itself.**
3. **Each round, every member pays the same amount** into the contract.
4. **One member takes the whole pot each round**, in the order they joined. Anyone can trigger the payout once everyone has paid, or once the round and its grace time are over.
5. **If a member skips a payment, their deposit covers it**, so the member whose turn it is still gets the full pot.
6. **When the last round is paid out, members claim back any unused deposit.**

Example: 3 members, 100 pUSD each per round.

```
Round 1:  A, B, C pay 100 each  ->  pot 300  ->  A receives 300
Round 2:  A, B, C pay 100 each  ->  pot 300  ->  B receives 300
Round 3:  A, B, C pay 100 each  ->  pot 300  ->  C receives 300
Finished: everyone claims their deposit back
```

**Key design choices**

- **No owner, no admin, no upgrade key.** Nobody can move member funds except through the rules above.
- **A deposit protects the receiver.** A missed payment is covered from the deposit instead of leaving a hole in the pot.
- **No backend.** The website reads the contract directly. Only the member's wallet signs transactions.
- **No personal data on-chain.** Only wallet addresses and amounts.

## Live proof on Avalanche Fuji

Network: Avalanche C-Chain **Fuji testnet**, chain ID `43113`.

| Contract | Address (public) |
|---|---|
| Komiti circle contract (`PatronusCircle`) | [`0x1884515e0d26492A8F18aE3435e2576A13730236`](https://build.avax.network/explorer/fuji/c-chain/address/0x1884515e0d26492A8F18aE3435e2576A13730236) |
| Test token (`pUSD`, play money) | [`0x0BA207377e88dcA619ECC7C81e6a27F76B7C9BeC`](https://build.avax.network/explorer/fuji/c-chain/address/0x0BA207377e88dcA619ECC7C81e6a27F76B7C9BeC) |

Complete circles have been run on these contracts:

- **Circle #1**, a full 2-member circle: [createCircle](https://build.avax.network/explorer/fuji/c-chain/tx/0x29e426e5d37f14964e39791f89b299fdaaf27a22a521d425404792cf94e5668c), [final payout](https://build.avax.network/explorer/fuji/c-chain/tx/0xde4601220de73e9d077dd011141580e098df0991a8b4702219334275022a8cb6).
- **Circle #2**, created and played through the website with a real browser wallet.
- **Circle #3**, a **missed payment**: one member skipped round 1, the deposit covered it, and the receiver still got the full pot ([settle transaction](https://build.avax.network/explorer/fuji/c-chain/tx/0x6f32f44d56f7319e1d4f1d4addee2bf5dab82826d7b02975f6372a096b7f1cc2)).

> Avalanche moved its official explorer into Builder Hub. Older `explorer-test.avax.network` links redirect there.

## Tech stack

| Layer | Technology |
|---|---|
| Blockchain | Avalanche C-Chain, Fuji testnet (EVM) |
| Smart contracts | Solidity 0.8.24, EVM target `cancun` |
| Contract libraries | OpenZeppelin Contracts 5 (`SafeERC20`, `ReentrancyGuard`, `ERC20`) |
| Contract tooling | Hardhat 2 with the Hardhat Toolbox, Chai tests |
| Website | React 19, Vite 8, ethers 6 |
| Wallets | Any EVM browser wallet, such as Core or MetaMask |
| Styling | Plain CSS, Manrope font, hand-drawn SVG illustrations (no stock or generated images) |
| Hosting | GitHub Pages, built by GitHub Actions |
| Tested on | Node.js 26 (Node 22 or newer is required) |

## How it is built

```
Browser (React app) ──reads──>  Avalanche Fuji public RPC  ──>  Komiti contract
        │                                                          ▲
        └──── wallet (Core / MetaMask) signs transactions ─────────┘
```

- **`PatronusCircle.sol`** holds all circles. Each circle stores its members, amounts, deposit, round length and grace time, and tracks who has paid each round.
- **`TestUSD.sol`** is a play-money ERC-20 token with a faucet (1,000 pUSD per address per hour) so anyone can try the app.
- **The website** loads circles straight from the contract. The member ledger is rebuilt from contract state, not from event logs, because Avalanche's public RPC only allows log queries over 100 blocks.
- **Round timing** is enforced by the contract using block time. Rounds can be 1 minute (for demos), weekly or monthly.

## Setup

### Requirements

- **Node.js 22 or newer** and npm
- **Git**
- A browser wallet such as [Core](https://core.app/) or MetaMask

### 1. Install

```bash
git clone <repository-url>
cd <repository-folder>
npm install                      # contracts and tooling
npm --prefix frontend install    # website
```

### 2. Run the contract tests

```bash
npm test
```

Expect **12 passing**. They cover the normal flow, missed payments, joining and leaving, and the rule checks.

### 3. Run the website locally

```bash
npm run web:dev
```

Open http://localhost:5173. The website already points at the deployed Fuji contracts, so you do not need to deploy anything to try it.

### 4. Prepare your wallet

1. Switch your wallet to **testnet mode** and the **Avalanche Fuji** network (chain ID 43113, RPC `https://api.avax-test.network/ext/bc/C/rpc`). The website will also offer to add and switch to Fuji when you connect.
2. Get free test AVAX for network fees from the [Fuji faucet](https://build.avax.network/console/primary-network/faucet). It needs a free Builder Hub account and allows one request per chain per day.
3. In the app, open **Home** and press **Get test pUSD** for play-money tokens.

### 5. Deploy your own copy of the contracts (optional)

Only needed if you want your own contracts instead of the ones above.

1. Copy `.env.example` to `.env`. It has two settings:

   | Setting | What it is |
   |---|---|
   | `FUJI_RPC_URL` | The Fuji RPC address. The default in the example file is fine. |
   | `DEPLOYER_PRIVATE_KEY` | The key of the wallet that pays for deployment. |

2. Fill in `DEPLOYER_PRIVATE_KEY` with a **brand-new throwaway wallet that holds only test AVAX**. Never use a wallet that holds real funds.
3. Deploy and update the website:

   ```bash
   npm run deploy:fuji     # deploys both contracts, writes deployments/fuji.json
   npm run export-abi      # copies the new addresses and ABIs into the website
   ```

> **Keep secrets out of the repository.** `.env` and `.demo-wallets.json` are listed in `.gitignore` and must never be committed or shared. The deployment file only contains public addresses.

### Deploy the website

The repository includes a GitHub Actions workflow (`.github/workflows/deploy.yml`) that builds the website and publishes it to GitHub Pages on every push to `main`.

1. Push the repository to GitHub.
2. In the repository, open **Settings → Pages** and set the source to **GitHub Actions**.
3. After the workflow finishes, the site is at `https://<your-username>.github.io/<repository-name>/`. The website uses hash-based routes, so it works from that sub-path.

To build locally instead: `npm run web:build` (output in `frontend/dist`).

### Optional: run the end-to-end scripts on Fuji

| Command | What it does |
|---|---|
| `npm run e2e:fuji` | Runs a complete 2-member, 2-round circle on the live contracts. |
| `npm run e2e:missed` | Runs a circle where one member skips a round and the deposit covers it. |
| `npm run demo:member-b` | Plays a second member for demos: joins circles created by one chosen address and pays each round. |

These scripts create a second throwaway wallet and keep it in the gitignored `.demo-wallets.json`. They use the same `.env` settings and spend a little test AVAX.

### All commands

| Command | Purpose |
|---|---|
| `npm test` | Run the contract tests |
| `npm run compile` | Compile the contracts |
| `npm run deploy:fuji` | Deploy to Fuji |
| `npm run export-abi` | Sync addresses and ABIs into the website |
| `npm run web:dev` | Start the website locally |
| `npm run web:build` | Build the website for hosting |

## Using the app

| Page | What you do there |
|---|---|
| **Home** | Before connecting: the idea in one screen. After connecting: your test balance, a button to get test pUSD, quick counts, and what needs you next. |
| **Circles** | See every circle with a progress ring. Filter by All, Mine, or Open to join. |
| **Circle page** | One card tells you what to do now: join, pay your share, pay out the pot, or claim your deposit. It also shows members, who paid each round, and the rules. |
| **Start a circle** | Choose the amount, number of members, round length and deposit size. A live preview shows the pot and your seats. |
| **Why Komiti** | The problem, the fix, and where the project honestly stands, with sources. |

The top bar always shows the **Smart contract** link (opens the public explorer), the **Test mode** note, and your wallet status. On a computer the app is a fixed dashboard: it never scrolls, and it scales to fit the window at any size. Phones get a scrolling layout with a bottom tab bar.

A quick way to try it alone: start a 2-member circle with 1-minute rounds, then run `npm run demo:member-b` to have a second member join and pay automatically. Pay your share, then press **Pay out the pot**.

## Project structure

```
contracts/
  PatronusCircle.sol      the circle logic (deposits, rounds, payouts)
  TestUSD.sol             play-money token with a faucet
test/
  PatronusCircle.test.js  12 contract tests
scripts/
  deploy.js               deploy both contracts to Fuji
  export-abi.js           copy ABIs and addresses into the website
  e2e-fuji.js             full circle on the live contracts
  e2e-missed.js           missed-payment circle on the live contracts
  play-b.js               plays a second member for demos
deployments/
  fuji.json               public contract addresses
frontend/
  src/pages/              Home, Circles, Circle, Create, Why
  src/components/         ring visual, shared UI parts, illustrations
  src/lib/                chain access, data loading, formatting, brand name
  src/styles.css          all styling
docs/
  Komiti-technical-report.pdf  full technical report
  Komiti-slides.pptx/.pdf      13-slide deck (Payments & Fintech track)
  figures/                     architecture, workflow and contract diagrams (SVG and PNG)
  screens/                     screenshots of the running site
LICENSE                   MIT license
.github/workflows/
  deploy.yml              builds and publishes the website
```

The product name lives in one file, `frontend/src/lib/brand.js`.

## Security and known limits

**What the contract does for safety**

- No owner, admin or upgrade path.
- Token transfers use OpenZeppelin `SafeERC20`, and state-changing functions are protected with `ReentrancyGuard`.
- Circle size is capped at 20 members, which keeps payout loops cheap. Measured gas: about 59k to pay out a round when everyone paid, about 204k in a 5-member circle where 4 members missed.
- The website never holds keys. Your wallet signs every transaction.

**Known limits, stated plainly**

- **Not audited.** Do not use real money.
- **Payout order is join order**, so early seats are more valuable. Bidding or fair randomness is future work.
- **A member who has already received the pot and then stops paying can only lose their deposit.** A larger deposit lowers this risk. Stronger collateral rules are future work.
- Only plain ERC-20 tokens are supported. Fee-on-transfer tokens, or tokens that can block transfers to a member, can break a circle that uses them. The website only creates circles with pUSD.
- **A late payment is accepted until someone pays out the round**, so the grace time is a soft deadline.
- **`npm audit` in the project root lists advisories in the Hardhat development toolchain.** They are not part of the website (`npm audit` there reports none). Fixing them needs a major Hardhat upgrade.
- **Real money needs approval.** Pakistan's regulator, PVARA, requires [prior authorization for stablecoin-related pilots touching Pakistani users](https://profit.pakistantoday.com.pk/2026/04/27/pvara-makes-prior-approval-mandatory-for-all-virtual-asset-pilots-and-partnerships). This prototype therefore uses a play-money token on a test network only.
- There is no way to turn tokens into rupees yet.

## Roadmap

1. Independent security audit.
2. Apply for a regulator sandbox before any real-money pilot.
3. Fairer payout ordering (bidding or verifiable randomness).
4. Stronger collateral options for early receivers.
5. A rupee on-ramp and off-ramp through a licensed partner.
6. Reminders and a mobile-friendly wallet flow.

## Sources

- World Bank, *Bringing Finance to Pakistan's Poor*: [report (PDF)](https://documents1.worldbank.org/curated/en/358531468057878762/pdf/486720WP0Bring10Box338916B01PUBLIC1.pdf)
- Dawn: [alleged losses in a Karachi committee scheme](https://www.dawn.com/news/1724659)
- Worldwide Savings Clubs Council: [ROSCAs overview](https://wsccouncil.org/savings-clubs/roscas)
- Zambrano et al., *Rotating savings and credit associations: A scoping review*, World Development Sustainability, 2023: [paper](https://doi.org/10.1016/j.wds.2023.100081)
- Dawn: [Oraan raises a $3 million seed round](https://www.dawn.com/news/1648752)
- Finextra: [Bloinx wins Finastra's Hack to the Future](https://www.finextra.com/pressarticle/87180/blockchain-based-savings-community-app-crowned-in-finastras-hack-to-the-future)
- Profit by Pakistan Today: [PVARA prior-approval advisory](https://profit.pakistantoday.com.pk/2026/04/27/pvara-makes-prior-approval-mandatory-for-all-virtual-asset-pilots-and-partnerships)
- Avalanche: [documentation](https://build.avax.network/docs), [Fuji faucet](https://build.avax.network/console/primary-network/faucet)

Some news sites block automated link checkers but open normally in a browser.

## License

[MIT](LICENSE). Copyright (c) 2026 Team Patronus.

## Contact

Wardah Haya, Team Patronus: wardahhayagiki.19@gmail.com
