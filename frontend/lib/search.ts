/** Keyword search (BM25) and Reciprocal Rank Fusion, small enough to read. */
export type Hit = { doc: number; score: number };

const STOP = new Set(
  "a an and are at be by can cannot could did do does for from get how i if in is it its me my no not of on or our so that the their them there they this to us was we what when where which who will with you your".split(" "),
);

/** Lowercase words. Codes such as E-4021 stay in one piece. */
export const terms = (text: string) => (text.toLowerCase().match(/[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*/gu) ?? []).filter((w) => !STOP.has(w));

const K1 = 1.2;
const B = 0.75;

export function bm25(query: string, docs: string[]): Hit[] {
  const split = docs.map(terms);
  const average = split.reduce((sum, t) => sum + t.length, 0) / docs.length;
  const rarity = (word: string) => {
    const n = split.filter((t) => t.includes(word)).length;
    return Math.log(1 + (docs.length - n + 0.5) / (n + 0.5));
  };
  const wanted = [...new Set(terms(query))];
  return split
    .map((t, doc) => ({
      doc,
      score: wanted.reduce((sum, word) => {
        const count = t.filter((x) => x === word).length;
        return count ? sum + (rarity(word) * count * (K1 + 1)) / (count + K1 * (1 - B + (B * t.length) / average)) : sum;
      }, 0),
    }))
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score);
}

export function fuse(lists: Hit[][], k: number): Hit[] {
  const scores = new Map<number, number>();
  for (const list of lists) list.forEach(({ doc }, i) => scores.set(doc, (scores.get(doc) ?? 0) + 1 / (k + i + 1)));
  return [...scores].map(([doc, score]) => ({ doc, score })).sort((a, b) => b.score - a.score);
}
