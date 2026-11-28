// A ring of seats, one per member slot: filled = received the pot, gold ring = receives next,
// small dot = paid this round, lime outline = you. The centre shows progress only
// (amounts are stated once, elsewhere on the page).
export default function Ring({ circle, meIndex = -1 }) {
  const { size, members, round, status, paid } = circle;
  const cx = 130, cy = 130, R = 92;
  const seat = size > 12 ? 12 : size > 8 ? 15 : 19;
  const finished = status === 3;
  const paidNow = status === 2 ? paid?.[round] || [] : [];

  const big = finished ? `${size}/${size}` : status === 2 ? `${round + 1}/${size}` : `${members.length}/${size}`;
  const small = finished ? "rounds paid out" : status === 2 ? "current round" : "seats filled";

  const label = finished
    ? "All members have received the pot."
    : status === 2
      ? `Round ${round + 1} of ${size}. Seat ${round + 1} receives the pot.`
      : `${members.length} of ${size} seats filled.`;

  return (
    <svg className="ring" viewBox="0 0 260 260" role="img" aria-label={`Circle with ${size} seats. ${label}`}>
      <circle cx={cx} cy={cy} r={R} fill="none" stroke="rgba(16,23,19,0.16)" strokeWidth="2" strokeDasharray="2 7" strokeLinecap="round" />
      {Array.from({ length: size }, (_, i) => {
        const a = (-90 + (360 / size) * i) * (Math.PI / 180);
        const x = cx + R * Math.cos(a);
        const y = cy + R * Math.sin(a);
        const filled = i < members.length;
        const received = finished || (status === 2 && i < round);
        const next = status === 2 && i === round;
        const me = i === meIndex;
        return (
          <g key={i}>
            {next && <circle cx={x} cy={y} r={seat + 6} fill="none" stroke="#e6b85c" strokeWidth="3" />}
            <circle
              cx={x}
              cy={y}
              r={seat}
              fill={received ? "#587a14" : filled ? "#ffffff" : "rgba(255,255,255,0.35)"}
              stroke={me ? "#8fb02a" : filled ? "#587a14" : "rgba(16,23,19,0.25)"}
              strokeWidth={me ? 4 : 1.8}
              strokeDasharray={filled ? "0" : "3 4"}
            />
            <text x={x} y={y + 4.5} textAnchor="middle" fontSize={seat > 15 ? 13 : 11} fontWeight="800" fill={received ? "#fff" : "#101713"}>
              {received ? "✓" : i + 1}
            </text>
            {paidNow[i] && !received && <circle cx={x + seat * 0.8} cy={y - seat * 0.8} r="5" fill="#8fb02a" stroke="#fff" strokeWidth="2" />}
          </g>
        );
      })}
      <text x={cx} y={cy + 10} textAnchor="middle" fontSize="34" fontWeight="600" letterSpacing="-1.5" fill="#101713">
        {big}
      </text>
      <text x={cx} y={cy + 30} textAnchor="middle" fontSize="11" fontWeight="700" fill="#55625a">
        {small}
      </text>
    </svg>
  );
}
