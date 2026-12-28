"use client";

import { Plus, X } from "lucide-react";
import { useMemo, useState } from "react";
import { dot, project, type Embedder } from "@/lib/embed";
import { useEmbedder } from "@/lib/use-embedder";
import { chip, field, LabNotes, panel } from "./kit";

const examples = [
  {
    name: "Same meaning, different words",
    query: "She felt ill and saw a doctor",
    others: ["The patient was treated at the hospital", "The physician asked about her symptoms", "They watched a film at home", "The team won the final match", "Oil prices fell sharply this week"],
    notice: "The closest sentence shares no important word with yours. Keyword search would have found nothing.",
  },
  {
    name: "One word, two meanings",
    query: "The bank approved the loan",
    others: ["The credit agreement was signed", "Interest rates went up", "They walked along the river bank", "A small boat crossed the water"],
    notice: "The river sentence contains the word \u201cbank\u201d and still lands far away, because the other words pull it towards water.",
  },
  {
    name: "Lost in the word \u201cno\u201d",
    query: "The food contains milk",
    others: ["The food contains no milk", "The food contains wheat", "This food is safe without milk", "The shop opens at nine"],
    notice: "The opposite statement gets almost a perfect score. For someone with an allergy, that is the worst possible match. Larger models do better here, but this weakness is real.",
  },
  {
    name: "Codes look alike",
    query: "What does error E-4021 mean?",
    others: ["Error E-4021 means the payment was rejected", "Error E-7730 means the file is too large", "Error E-1188 means the connection was lost", "Call the support team if a payment fails"],
    notice: "The sentence with the exact code is not the winner. This is why keyword search is still worth running, as the hybrid search lab shows.",
  },
];

const W = 520;
const H = 380;

function Map({ query, others, embedder }: { query: string; others: string[]; embedder: Embedder }) {
  const labels = ["You", ...others.map((_, i) => String(i + 1))];
  const points = project([query, ...others].map(embedder.embed));
  const reach = Math.max(...points.flat().map(Math.abs), 0.01);
  const spots = points.map(([x, y]) => [W / 2 + (x / reach) * (W / 2 - 50), H / 2 + (y / reach) * (H / 2 - 45)] as const);

  // Sentences on almost the same spot share one label, such as "You, 1".
  const groups: { at: readonly [number, number]; members: number[] }[] = [];
  spots.forEach((at, i) => {
    const near = groups.find((g) => Math.hypot(g.at[0] - at[0], g.at[1] - at[1]) < 26);
    if (near) near.members.push(i);
    else groups.push({ at, members: [i] });
  });

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Map of the sentences. Closer points have closer meaning." className="w-full">
      <path d={`M${W / 2} 16V${H - 16}M16 ${H / 2}H${W - 16}`} className="stroke-line" strokeDasharray="3 6" />
      {groups.map(({ at: [x, y], members }) => {
        const mine = members.includes(0);
        const text = members.map((m) => labels[m]).join(", ");
        return (
          <g key={members.join()}>
            <circle cx={x} cy={y} r={mine ? 9 : 7} className={mine ? "fill-accent" : "fill-bg stroke-muted"} strokeWidth={2.5} />
            <text x={x} y={y - 17} textAnchor="middle" className={mine ? "fill-accent" : "fill-text"} fontSize={16} fontWeight={600}>{text}</text>
          </g>
        );
      })}
    </svg>
  );
}

const PREVIEW = 12;
const decimals = (x: number) => x.toFixed(3).replace("-0.000", "0.000");

/** What a sentence is turned into: the actual list of numbers, and how many there are. */
function ConvertedValue({ sentences, embedder, failed }: { sentences: string[]; embedder: Embedder | null; failed: boolean }) {
  const [picked, setPicked] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const at = picked < sentences.length ? picked : 0; // the picked sentence may have been removed
  const vector = embedder ? [...embedder.embed(sentences[at])] : [];
  const known = vector.some(Boolean);
  const hidden = showAll ? 0 : vector.length - PREVIEW;

  return (
    <section aria-label="Converted value" className="mt-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="font-medium">Converted value</h2>
        {known && <p className="text-[15px]" role="status"><span className="font-semibold tabular-nums text-accent">{vector.length}</span> numbers in the list</p>}
      </div>
      <div role="group" aria-label="Sentence to show" className="mt-2 flex flex-wrap gap-1.5">
        {sentences.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={at === i}
            aria-label={i ? `Sentence ${i}` : "Your sentence"}
            onClick={() => setPicked(i)}
            className={`h-8 min-w-8 rounded-lg border px-2.5 text-sm ${at === i ? "border-accent bg-accent-soft text-text" : "border-line bg-bg text-muted hover:text-text"}`}
          >
            {i || "You"}
          </button>
        ))}
      </div>
      <div className="mt-2 rounded-lg border border-line bg-bg px-3.5 py-3">
        {known ? (
          <>
            <p className="break-words font-mono text-sm leading-relaxed">
              [{vector.slice(0, vector.length - hidden).map(decimals).join(", ")}{hidden > 0 && <span className="text-faint">, … {hidden} more</span>}]
            </p>
            <button type="button" aria-expanded={showAll} onClick={() => setShowAll(!showAll)} className="mt-2 text-sm font-medium text-accent hover:underline">{showAll ? "Show fewer" : `Show all ${vector.length} numbers`}</button>
          </>
        ) : (
          <p className="text-[15px] text-muted">{embedder ? "Nothing to convert. The model knows none of these words." : failed ? "The word vectors did not load. Reload the page to try again." : "Loading the word vectors…"}</p>
        )}
      </div>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        <span className="font-medium text-text">Not human readable.</span> No single number stands for a word or an idea. The list only becomes useful when it is compared with another list, which gives the scores below.
        {known && ` Short or long, every sentence becomes ${vector.length} numbers.`}
      </p>
    </section>
  );
}

export function EmbeddingsLab() {
  const { embedder, failed } = useEmbedder();
  const [picked, setPicked] = useState<number | null>(0);
  const [query, setQuery] = useState(examples[0].query);
  const [others, setOthers] = useState(examples[0].others);

  const scores = useMemo(() => {
    if (!embedder) return null;
    const q = embedder.embed(query);
    return others.map((text) => dot(q, embedder.embed(text)));
  }, [embedder, query, others]);
  const best = scores ? Math.max(...scores) : 0;
  const unknown = embedder ? [...new Set([query, ...others].flatMap(embedder.unknown))] : [];

  const edit = (next: string[]) => {
    setOthers(next);
    setPicked(null);
  };

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {examples.map((e, i) => (
          <button key={e.name} type="button" aria-pressed={picked === i} className={chip(picked === i)} onClick={() => { setPicked(i); setQuery(e.query); setOthers(e.others); }}>{e.name}</button>
        ))}
      </div>

      <div className="mt-6 grid items-start gap-6 @3xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <section className={panel}>
          <label className="block font-medium">
            Your sentence
            <input value={query} onChange={(e) => { setQuery(e.target.value); setPicked(null); }} className={`${field} mt-2 h-12 font-normal`} />
          </label>
          <ConvertedValue sentences={[query, ...others]} embedder={embedder} failed={failed} />
          <h2 className="mt-6 font-medium">How close is each of these?</h2>
          <ol className="mt-3 space-y-4">
            {others.map((text, i) => {
              const score = scores?.[i];
              const top = score !== undefined && score === best && best > 0;
              return (
                <li key={i}>
                  <div className="flex items-center gap-2.5">
                    <span className="w-5 shrink-0 text-center text-[15px] font-semibold text-muted">{i + 1}</span>
                    <input aria-label={`Sentence ${i + 1}`} value={text} onChange={(e) => edit(others.map((o, j) => (j === i ? e.target.value : o)))} className={`${field} h-10 text-[15px]`} />
                    <button type="button" aria-label={`Remove sentence ${i + 1}`} disabled={others.length < 3} onClick={() => edit(others.filter((_, j) => j !== i))} className="grid size-9 shrink-0 place-items-center rounded-lg text-faint hover:bg-raised hover:text-text disabled:invisible"><X size={16} /></button>
                  </div>
                  <div className="ml-[30px] mr-[46px] mt-2 flex items-center gap-3">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-raised">
                      <div className={`h-full rounded-full transition-[width] duration-300 ${top ? "bg-done" : "bg-accent"}`} style={{ width: `${Math.max(0, score ?? 0) * 100}%` }} />
                    </div>
                    <span className={`w-24 text-right text-sm tabular-nums ${top ? "font-medium text-done" : "text-muted"}`}>{score === undefined ? "" : `${top ? "closest " : ""}${score.toFixed(2)}`}</span>
                  </div>
                </li>
              );
            })}
          </ol>
          {others.length < 8 && (
            <button type="button" onClick={() => edit([...others, ""])} className="ml-[30px] mt-4 flex items-center gap-1.5 text-[15px] font-medium text-accent hover:underline"><Plus size={16} aria-hidden /> Add a sentence</button>
          )}
          {unknown.length > 0 && <p className="mt-5 text-sm text-muted">Skipped, because this small model never learned them: {unknown.join(", ")}.</p>}
        </section>

        <div className="space-y-6">
          <section className={panel}>
            <h2 className="font-medium">Map of meaning</h2>
            {embedder ? <Map query={query} others={others} embedder={embedder} /> : <p className="py-24 text-center text-muted">{failed ? "The word vectors did not load. Reload the page to try again." : "Loading the word vectors (1.3 MB)…"}</p>}
            <p className="text-sm leading-relaxed text-muted">Each sentence is 100 numbers, squeezed down to 2 so it can be drawn. Trust the scores, and use the map as a sketch.</p>
          </section>
          {picked !== null && (
            <section className="rounded-xl bg-accent-soft px-5 py-4 leading-relaxed">
              <h2 className="font-semibold">What to notice</h2>
              <p className="mt-1">{examples[picked].notice}</p>
            </section>
          )}
        </div>
      </div>

      <LabNotes
        real="The vectors, the scores and the map are all computed in this page as you type. Nothing is sent anywhere."
        simplified="A sentence here is the average of its word vectors (GloVe, about 9,000 words), so word order and digits are ignored. Real embedding models read the whole sentence. They score better, but they share the same weak spots."
      />
    </>
  );
}
