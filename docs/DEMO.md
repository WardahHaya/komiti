# Demo guide

Two things in one file: a 90-second video script, and a checklist to run before recording or presenting.

## Before you start (5 minutes)

1. Core wallet is unlocked, **testnet mode on**, network **Avalanche Fuji**.
2. You hold at least **0.05 AVAX** and **300 pUSD**. If pUSD is low, press **Get test pUSD** in the app.
3. Member B is ready: from the project folder run `npm run demo:member-b` and leave it running. It joins only circles created by your address and pays each round.
4. Open https://wardahhaya.github.io/komiti/ and the Fuji explorer (https://build.avax.network/explorer/fuji/c-chain) in two tabs.
5. Close notifications. Zoom the browser to 110% so text is readable on video.

## 90-second video script

| Time | Show | Say |
|---|---|---|
| 0:00 | Home page | "In Pakistan it's called a kameti. Elsewhere: tanda, susu, chit fund. A group pays in every month and one person takes the pot. It works on trust, until the organizer disappears." |
| 0:12 | Why Komiti page, the three numbers | "A World Bank report lists committees as the second most common informal way to save in Pakistan. One alleged scheme lost about 420 million rupees. The weak point is whoever holds the money." |
| 0:28 | Start a circle page: 100 pUSD, 2 members, 1 minute, deposit 1×. Create. | "Komiti replaces the organizer with a smart contract on Avalanche. Everyone locks a deposit, everyone pays each round, and the contract pays the pot in turn." |
| 0:45 | Circle page: B joins, ring fills | "A second member joins. The circle starts automatically." |
| 0:55 | Pay 100 pUSD, then Pay out the pot | "I pay my share. When everyone has paid, anyone can trigger the payout. The pot goes to seat one." |
| 1:10 | Open circle #3 (missed payment) | "If someone skips a round, their deposit covers it, so the receiver still gets the full pot." |
| 1:20 | Explorer tab: the contract | "Every step is a public transaction on Avalanche Fuji. No organizer, no admin key." |
| 1:28 | Closing line | "Testnet prototype today, regulator sandbox next. Komiti, by Team Patronus." |

Keep to the real numbers shown on the site. Do not claim users, revenue, or partners.

## Honest answers to likely judge questions

- **"Is it audited?"** No. It is a testnet prototype with 12 automated tests and complete circles run on Fuji.
- **"What if someone takes the pot and stops paying?"** They lose their deposit. A higher deposit multiple lowers the risk. Collateral tiers are future work.
- **"Why not real money?"** Stablecoin-related pilots touching Pakistani users need prior approval from PVARA. The plan is a sandbox application.
- **"Why blockchain?"** The contract replaces the trusted organizer, and every payment is publicly checkable.
- **"Who else does this?"** Oraan in Pakistan, and Bloinx on-chain. Our difference is that no company or organizer holds the pot.
- **"How is payout order decided?"** By join order today. Bidding or fair randomness is future work.

## Backup plan

If the wallet or network misbehaves on stage: show the recorded video, then open the finished circles #2 and #3 on the live site and the explorer links. They are real on-chain history.
