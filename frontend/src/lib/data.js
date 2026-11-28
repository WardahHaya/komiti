// Pure data loading from contract objects. Works with any ethers Contract (read-only is enough).
// History is rebuilt from contract state, not event logs: Avalanche's public RPC only allows
// log queries over 100 blocks, so state reads are the reliable way to show the full ledger.

export function toCircle(id, raw) {
  return {
    id: Number(id),
    token: raw.token,
    creator: raw.creator,
    contribution: raw.contribution,
    deposit: raw.deposit,
    period: Number(raw.period),
    grace: Number(raw.grace),
    startTime: Number(raw.startTime),
    size: Number(raw.size),
    round: Number(raw.round),
    status: Number(raw.status),
    members: [...raw.members],
  };
}

export async function loadSummary(circle, id) {
  const raw = await circle.getCircle(id);
  const c = toCircle(id, raw);
  return c.status === 0 ? null : c;
}

export async function loadCircle(circle, id) {
  const c = await loadSummary(circle, id);
  if (!c) return null;

  // rounds that can have payment data: all settled rounds plus the current one
  const roundsToRead = c.status === 1 ? 0 : c.status === 3 ? c.size : Math.min(c.round + 1, c.size);
  const paid = [];
  for (let r = 0; r < roundsToRead; r++) {
    paid.push(await Promise.all(c.members.map((m) => circle.hasPaid(id, r, m))));
  }
  const deposits = await Promise.all(c.members.map((m) => circle.depositOf(id, m)));
  const missed = await Promise.all(c.members.map((m) => circle.missedCount(id, m)));

  return { ...c, paid, deposits, missed: missed.map(Number) };
}

// `me` (optional wallet address) adds `mine` and `needsPay` to each circle.
export async function loadList(circle, limit = 30, me = null) {
  const count = Number(await circle.circleCount());
  const ids = [];
  for (let i = count; i >= 1 && ids.length < limit; i--) ids.push(i);
  const circles = (await Promise.all(ids.map((id) => loadSummary(circle, id)))).filter(Boolean);

  if (me) {
    const nowSec = Math.floor(Date.now() / 1000);
    await Promise.all(
      circles.map(async (c) => {
        c.meIndex = c.members.findIndex((m) => m.toLowerCase() === me.toLowerCase());
        c.mine = c.meIndex >= 0;
        c.needsPay = false;
        if (c.mine && c.status === 2 && nowSec >= c.startTime + c.round * c.period) {
          c.needsPay = !(await circle.hasPaid(c.id, c.round, me));
        }
      })
    );
  }
  return { count, circles };
}
