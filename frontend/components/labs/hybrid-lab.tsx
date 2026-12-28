"use client";

import { Check, Search } from "lucide-react";
import { useState } from "react";
import { dot } from "@/lib/embed";
import { bm25, fuse, terms, type Hit } from "@/lib/search";
import { useEmbedder } from "@/lib/use-embedder";
import { chip, Knob, LabNotes, panel } from "./kit";

const docs = [
  "Locked account. If you cannot sign in, ask for a new security code. We send it to the email address on your account.",
  "Error E-4021. The bank rejected the card payment. Ask the customer to use another card or to call their bank.",
  "Error E-7730. The attached file is too large to send. Split it into smaller files and try again.",
  "Error E-1188. The connection was lost during payment. Check the order before you try again, so nobody pays twice.",
  "Returning an item. Send it back within 30 days and we return your money to the same card.",
  "Delivery times. Standard orders arrive in three to five working days. Express orders arrive the next day.",
  "Missing package. If your order is late, open the tracking page. After ten days we send a replacement.",
  "Ending your membership. You can cancel at any time. You keep full access until the end of the month you paid for.",
  "Damaged goods. Send us a photo of the broken item and we will repair or replace it for free.",
  "Priya Nair, first week plan. Meet the team leader on Monday, collect a computer, and complete the tax form by Friday.",
  "New employees. Everyone who joins the company gets a computer, a team leader and a training plan for the first month.",
  "Store hours. We open at nine and close at six. We are closed on public holidays.",
];
const title = (doc: number) => docs[doc].slice(0, docs[doc].indexOf(". "));
const body = (doc: number) => docs[doc].slice(docs[doc].indexOf(". ") + 2);

const examples = [
  { q: "What is error E-4021?", right: 1, why: "An exact code. Keyword search matches the string itself, while to the vectors all error pages mean nearly the same thing." },
  { q: "How long does shipping take?", right: 5, why: "The passage says \u201cdelivery\u201d and \u201carrive\u201d, never \u201cshipping\u201d. Only the vectors can connect them." },
  { q: "What does Priya do on Monday?", right: 9, why: "A name is rare, so keyword search gives it a lot of weight. The vectors have never seen it." },
  { q: "I want to stop paying each month", right: 7, why: "Enough shared words for one method and enough shared meaning for the other." },
  { q: "I lost access to my profile", right: 0, why: "Keyword search latches on to \u201clost\u201d and \u201caccess\u201d in the wrong passages, and those votes count in the merge. Fusion does not always improve on the better list." },
  { q: "When will my purchase get here?", right: 5, why: "Neither method ranks it near the top, and merging two lists cannot add what both of them missed. Rewriting the question would help here." },
];

const place = (hits: Hit[], doc: number) => hits.findIndex((h) => h.doc === doc) + 1;

export function HybridLab() {
  const { embedder, failed } = useEmbedder();
  const [query, setQuery] = useState(examples[0].q);
  const [k, setK] = useState(60);
  const [depth, setDepth] = useState(5);

  const example = examples.find((e) => e.q === query);
  const wanted = new Set(terms(query));
  const keyword = bm25(query, docs).slice(0, depth);
  const q = embedder?.embed(query);
  const vector = q && q.some(Boolean) ? docs.map((text, doc) => ({ doc, score: dot(q, embedder!.embed(text)) })).sort((a, b) => b.score - a.score).slice(0, depth) : [];
  const merged = fuse([keyword, vector], k).slice(0, depth);

  const columns = [
    { name: "Keyword", sub: "BM25 score", hits: keyword, show: (h: Hit) => h.score.toFixed(1), empty: "No passage contains any of these words." },
    { name: "Vector", sub: "Cosine similarity", hits: vector, show: (h: Hit) => h.score.toFixed(2), empty: embedder ? "The model knows none of these words." : failed ? "The word vectors did not load. Reload the page to try again." : "Loading the word vectors…" },
    { name: "Hybrid", sub: "Merged by position", hits: merged, show: (h: Hit) => h.score.toFixed(4), empty: "Nothing to merge." },
  ];

  return (
    <>
      <label className="flex items-center gap-3 rounded-xl border border-line bg-surface px-4 focus-within:border-accent">
        <Search size={19} className="shrink-0 text-faint" aria-hidden />
        <span className="sr-only">Your question</span>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Ask the help centre" className="h-12 w-full bg-transparent text-[17px] outline-none placeholder:text-faint" />
      </label>
      <div className="mt-3 flex flex-wrap gap-2">
        {examples.map((e) => <button key={e.q} type="button" aria-pressed={query === e.q} onClick={() => setQuery(e.q)} className={chip(query === e.q)}>{e.q}</button>)}
      </div>

      <div className="mt-7 grid gap-5 @3xl:grid-cols-3">
        {columns.map((c) => {
          const rank = example ? place(c.hits, example.right) : 0;
          return (
            <section key={c.name} className={`${panel} ${c.name === "Hybrid" ? "border-accent" : ""}`}>
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-lg font-semibold">{c.name}</h2>
                <p className="text-sm text-muted">{c.sub}</p>
              </div>
              {example && c.hits.length > 0 && (
                <p className={`mt-1 text-[15px] font-medium ${rank === 1 ? "text-done" : rank ? "text-warn" : "text-hard"}`}>{rank ? `Right passage is number ${rank}` : `Right passage is not in the top ${depth}`}</p>
              )}
              <ol className="mt-4 space-y-1.5">
                {c.hits.map((h, i) => {
                  const right = example?.right === h.doc;
                  const shared = c.name === "Keyword" ? [...new Set(terms(docs[h.doc]).filter((t) => wanted.has(t)))] : [];
                  const from = c.name === "Hybrid" ? [["keyword", place(keyword, h.doc)], ["vector", place(vector, h.doc)]].filter(([, n]) => n).map(([n, r]) => `${n} ${r}`).join(", ") : "";
                  return (
                    <li key={h.doc} className={`flex gap-3 rounded-lg px-3 py-2.5 ${right ? "bg-done-soft" : "bg-bg"}`}>
                      <span className="w-4 shrink-0 text-[15px] tabular-nums text-faint">{i + 1}</span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5 text-[15px] font-medium leading-snug">{title(h.doc)}{right && <Check size={15} className="shrink-0 text-done" aria-label="Right passage" />}</span>
                        {(shared.length > 0 || from) && <span className="mt-0.5 block text-[13px] text-muted">{shared.length ? `matched: ${shared.join(", ")}` : `from ${from}`}</span>}
                      </span>
                      <span className="shrink-0 text-sm tabular-nums text-muted">{c.show(h)}</span>
                    </li>
                  );
                })}
              </ol>
              {c.hits.length === 0 && <p className="mt-4 text-[15px] text-muted">{c.empty}</p>}
            </section>
          );
        })}
      </div>

      <div className="mt-6 grid items-start gap-6 @3xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section className="rounded-xl bg-accent-soft px-5 py-4 leading-relaxed">
          <h2 className="font-semibold">{example ? "Why this happens" : "Your own question"}</h2>
          <p className="mt-1">{example?.why ?? "Compare the three lists. Which passage would you have wanted, and which method found it?"}</p>
        </section>
        <section className={`${panel} space-y-5`}>
          <Knob label="Results taken from each" value={depth} min={1} max={12} onChange={setDepth} />
          <div>
            <Knob label="RRF constant k" value={k} min={1} max={100} onChange={setK} />
            <p className="mt-1.5 text-sm leading-relaxed text-muted">Each list gives a passage 1 / (k + position). A small k makes first place count for much more.</p>
          </div>
        </section>
      </div>

      <details className="mt-6 rounded-xl border border-line">
        <summary className="px-5 py-3.5 font-medium">The {docs.length} passages being searched</summary>
        <ol className="grid gap-x-10 gap-y-4 border-t border-line px-5 py-5 text-[15px] leading-relaxed @2xl:grid-cols-2">
          {docs.map((d, i) => <li key={d}><span className="font-medium">{title(i)}.</span> <span className="text-muted">{body(i)}</span></li>)}
        </ol>
      </details>

      <LabNotes
        real="BM25, the vector search and the merge all run in this page on the passages above. Type any question and the lists update."
        simplified="Twelve passages instead of thousands, and averaged word vectors in place of a full embedding model. There is no reranker, because one is too large to run here. Its job would be to reorder the hybrid list."
      />
    </>
  );
}
