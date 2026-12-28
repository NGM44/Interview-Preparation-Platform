import type { TopicSlug } from "@/content/curriculum";

/** Passages on the left, the three that were retrieved, and the answer they feed. */
function RagArt() {
  const picked = new Set(["1-0", "0-2", "2-3"]);
  return (
    <>
      {[0, 1, 2, 3].flatMap((row) =>
        [0, 1, 2].map((col) => (
          <rect key={`${col}-${row}`} x={36 + col * 42} y={32 + row * 25} width="34" height="17" rx="4" fill="#fff" fillOpacity={picked.has(`${col}-${row}`) ? 1 : 0.16} />
        )),
      )}
      <g fill="none" stroke="#a9b8ff" strokeWidth="2">
        <path d="M112 40.5C172 40.5 172 80 214 80" />
        <path d="M70 90.5C150 90.5 160 80 214 80" />
        <path d="M154 115.5C184 115.5 184 80 214 80" />
      </g>
      <rect x="214" y="46" width="72" height="68" rx="9" fill="#a9b8ff" />
      <path d="M227 65h46M227 80h46M227 95h26" stroke="#1f2a74" strokeWidth="5" strokeLinecap="round" />
    </>
  );
}

/** A STAR answer on a timeline. Widths are the shares given in the STAR lesson. */
function BehaviourArt() {
  const parts = [["S", 15], ["T", 10], ["A", 55], ["R", 20]] as const;
  const scale = 2.48;
  return parts.map(([letter, share], i) => {
    const x = 36 + parts.slice(0, i).reduce((sum, [, s]) => sum + s, 0) * scale;
    const main = letter === "A";
    return (
      <g key={letter}>
        <rect x={x} y={30 + i * 26} width={share * scale - 3} height="21" rx="5" fill={main ? "#ffc2d8" : "#fff"} fillOpacity={main ? 1 : 0.28} />
        <text x={x + (share * scale - 3) / 2} y={45 + i * 26} textAnchor="middle" fontSize="13" fontWeight="700" fill={main ? "#5c1a3c" : "#fff"}>{letter}</text>
      </g>
    );
  });
}

/** A model calling tools in a loop. */
function AgentsArt() {
  return (
    <g transform="translate(-16)">
      <g fill="none" stroke="#8fe3cf" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M126 56C150 36 178 36 204 56" />
        <path d="m194 55.5 10 .5-3-9.5" />
        <path d="M204 104C178 124 150 124 126 104" />
        <path d="m136 105-10-1 3 9.5" />
      </g>
      <circle cx="98" cy="80" r="29" fill="#8fe3cf" />
      <path d="M86 80h.01M98 80h.01M110 80h.01" stroke="#0d4a44" strokeWidth="7" strokeLinecap="round" />
      {[40, 69, 98].map((y, i) => (
        <g key={y}>
          <rect x="216" y={y} width="68" height="22" rx="6" fill="#fff" fillOpacity={i === 1 ? 1 : 0.2} />
          <path d={`M227 ${y + 11}h${[34, 44, 26][i]}`} stroke={i === 1 ? "#0d4a44" : "#fff"} strokeOpacity={i === 1 ? 1 : 0.7} strokeWidth="4" strokeLinecap="round" />
        </g>
      ))}
    </g>
  );
}

const covers = {
  rag: { background: "#1f2a74", Art: RagArt },
  behaviour: { background: "#5c1a3c", Art: BehaviourArt },
  agents: { background: "#0d4a44", Art: AgentsArt },
} satisfies Record<TopicSlug, unknown>;

export const coverColor = (topic: TopicSlug) => covers[topic].background;

export function SubjectCover({ topic, className = "" }: { topic: TopicSlug; className?: string }) {
  const { background, Art } = covers[topic];
  return (
    <svg viewBox="0 0 320 160" preserveAspectRatio="xMidYMid slice" aria-hidden className={`block w-full ${className}`} style={{ background }}>
      <Art />
    </svg>
  );
}
