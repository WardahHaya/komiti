const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time, loadFixture } = require("@nomicfoundation/hardhat-network-helpers");

const U = (n) => BigInt(n) * 1_000_000n; // 6 decimals, like USDC
const PERIOD = 3600;
const GRACE = 600;

async function deploy() {
  const [creator, a, b, outsider] = await ethers.getSigners();
  const token = await (await ethers.getContractFactory("TestUSD")).deploy();
  const circle = await (await ethers.getContractFactory("PatronusCircle")).deploy();
  const members = [creator, a, b];
  for (const m of members) {
    await token.connect(m).faucet(); // 1000 pUSD each
    await token.connect(m).approve(await circle.getAddress(), ethers.MaxUint256);
  }
  return { token, circle, creator, a, b, outsider, members };
}

// 3 members, 100 pUSD each per round, deposit = 2 x contribution
async function fullCircle() {
  const ctx = await deploy();
  const { circle, token, a, b } = ctx;
  await circle.createCircle(await token.getAddress(), U(100), 2, 3, PERIOD, GRACE);
  await circle.connect(a).join(1);
  await circle.connect(b).join(1);
  return ctx;
}

describe("PatronusCircle", () => {
  describe("setup", () => {
    it("rejects bad parameters", async () => {
      const { circle, token } = await loadFixture(deploy);
      const t = await token.getAddress();
      await expect(circle.createCircle(t, 0, 1, 3, PERIOD, GRACE)).to.be.revertedWithCustomError(circle, "BadParams");
      await expect(circle.createCircle(t, U(1), 1, 1, PERIOD, GRACE)).to.be.revertedWithCustomError(circle, "BadParams");
      await expect(circle.createCircle(t, U(1), 4, 3, PERIOD, GRACE)).to.be.revertedWithCustomError(circle, "BadParams");
      await expect(circle.createCircle(t, U(1), 1, 3, 10, GRACE)).to.be.revertedWithCustomError(circle, "BadParams");
      await expect(circle.createCircle(t, U(1), 1, 3, PERIOD, PERIOD + 1)).to.be.revertedWithCustomError(circle, "BadParams");
    });

    it("creator joins automatically and locks a deposit", async () => {
      const { circle, token, creator } = await loadFixture(deploy);
      await circle.createCircle(await token.getAddress(), U(100), 2, 3, PERIOD, GRACE);
      expect(await circle.isMember(1, creator.address)).to.equal(true);
      expect(await circle.depositOf(1, creator.address)).to.equal(U(200));
      expect(await token.balanceOf(await circle.getAddress())).to.equal(U(200));
    });

    it("starts when the last member joins and blocks extra joins", async () => {
      const { circle, outsider } = await loadFixture(fullCircle);
      expect((await circle.getCircle(1)).status).to.equal(2n); // Active
      await expect(circle.connect(outsider).join(1)).to.be.revertedWithCustomError(circle, "WrongStatus");
    });

    it("lets a member leave before start and refunds the deposit", async () => {
      const { circle, token, a } = await loadFixture(deploy);
      await circle.createCircle(await token.getAddress(), U(100), 2, 3, PERIOD, GRACE);
      await circle.connect(a).join(1);
      const before = await token.balanceOf(a.address);
      await circle.connect(a).leave(1);
      expect(await token.balanceOf(a.address)).to.equal(before + U(200));
      expect(await circle.isMember(1, a.address)).to.equal(false);
      expect((await circle.getCircle(1)).members.length).to.equal(1);
    });

    it("rejects double joins", async () => {
      const { circle, token, a } = await loadFixture(deploy);
      await circle.createCircle(await token.getAddress(), U(100), 2, 3, PERIOD, GRACE);
      await circle.connect(a).join(1);
      await expect(circle.connect(a).join(1)).to.be.revertedWithCustomError(circle, "AlreadyMember");
    });
  });

  describe("happy path", () => {
    it("pays each member the full pot in join order, then returns deposits", async () => {
      const { circle, token, members } = await loadFixture(fullCircle);

      for (let round = 0; round < 3; round++) {
        if (round > 0) await time.increaseTo(Number(await circle.roundStart(1, round)));
        for (const m of members) await circle.connect(m).contribute(1);

        const recipient = members[round];
        const before = await token.balanceOf(recipient.address);
        await expect(circle.settleRound(1))
          .to.emit(circle, "RoundSettled")
          .withArgs(1, round, recipient.address, U(300), 0);
        expect(await token.balanceOf(recipient.address)).to.equal(before + U(300));
      }

      expect((await circle.getCircle(1)).status).to.equal(3n); // Completed

      for (const m of members) {
        const before = await token.balanceOf(m.address);
        await circle.connect(m).claimDeposit(1);
        expect(await token.balanceOf(m.address)).to.equal(before + U(200));
      }
      // everything went back out
      expect(await token.balanceOf(await circle.getAddress())).to.equal(0n);
    });
  });

  describe("rules", () => {
    it("blocks non-members, double payment and early settlement", async () => {
      const { circle, outsider, creator } = await loadFixture(fullCircle);
      await expect(circle.connect(outsider).contribute(1)).to.be.revertedWithCustomError(circle, "NotMember");
      await circle.connect(creator).contribute(1);
      await expect(circle.connect(creator).contribute(1)).to.be.revertedWithCustomError(circle, "AlreadyPaid");
      await expect(circle.settleRound(1)).to.be.revertedWithCustomError(circle, "NotSettleable");
    });

    it("does not let anyone pay for the next round early", async () => {
      const { circle, members } = await loadFixture(fullCircle);
      for (const m of members) await circle.connect(m).contribute(1);
      await circle.settleRound(1);
      await expect(circle.connect(members[0]).contribute(1)).to.be.revertedWithCustomError(circle, "RoundNotOpen");
    });

    it("blocks claiming deposits before completion", async () => {
      const { circle, creator } = await loadFixture(fullCircle);
      await expect(circle.connect(creator).claimDeposit(1)).to.be.revertedWithCustomError(circle, "WrongStatus");
    });
  });

  describe("missed payments", () => {
    it("covers a missed contribution from the deposit so the receiver is still paid in full", async () => {
      const { circle, token, creator, a, b } = await loadFixture(fullCircle);
      await circle.connect(creator).contribute(1);
      await circle.connect(a).contribute(1);
      // b never pays

      await time.increase(PERIOD + GRACE + 1);
      const before = await token.balanceOf(creator.address);
      await expect(circle.settleRound(1))
        .to.emit(circle, "DepositCovered")
        .withArgs(1, 0, b.address)
        .and.to.emit(circle, "RoundSettled")
        .withArgs(1, 0, creator.address, U(300), 0);

      expect(await token.balanceOf(creator.address)).to.equal(before + U(300));
      expect(await circle.depositOf(1, b.address)).to.equal(U(100));
      expect(await circle.missedCount(1, b.address)).to.equal(1);
    });

    it("pays only what exists once a member's deposit runs out", async () => {
      const { circle, token, creator, a, b } = await loadFixture(fullCircle);

      // b misses all three rounds; deposit (200) covers two of them
      const expectedUncovered = [0, 0, 1];
      for (let round = 0; round < 3; round++) {
        // a late settlement can leave the next round already open, so only wait if needed
        const opensAt = Number(await circle.roundStart(1, round));
        if ((await time.latest()) < opensAt) await time.increaseTo(opensAt);
        await circle.connect(creator).contribute(1);
        await circle.connect(a).contribute(1);
        await time.increase(PERIOD + GRACE + 1);

        const recipient = [creator, a, b][round];
        const payout = U(100) * BigInt(3 - expectedUncovered[round]);
        const before = await token.balanceOf(recipient.address);
        await circle.settleRound(1);
        expect(await token.balanceOf(recipient.address)).to.equal(before + payout);
      }

      expect(await circle.depositOf(1, b.address)).to.equal(0n);
      await expect(circle.connect(b).claimDeposit(1)).to.be.revertedWithCustomError(circle, "NothingToClaim");
    });
  });

  describe("TestUSD faucet", () => {
    it("enforces a cooldown", async () => {
      const { token, creator } = await loadFixture(deploy);
      await expect(token.connect(creator).faucet()).to.be.revertedWithCustomError(token, "FaucetCooldown");
      await time.increase(3601);
      await token.connect(creator).faucet();
    });
  });
});
