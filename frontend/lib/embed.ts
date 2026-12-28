/**
 * Text to vector, in the browser. Same method as the chunking lab: a weighted
 * average of GloVe word vectors, with very common words counting least.
 */
export type WordVectors = { dims: number; words: string; ranks: number[]; data: string };
export type Embedder = { embed: (text: string) => Float64Array; unknown: (text: string) => string[] };

const words = (text: string) => text.toLowerCase().match(/[a-z]+/g) ?? [];

export function makeEmbedder(source: WordVectors): Embedder {
  const { dims, ranks } = source;
  const raw = atob(source.data);
  const index = new Map(source.words.split(" ").map((w, i) => [w, i]));
  const values = Int8Array.from(raw, (c) => c.charCodeAt(0));
  const weight = ranks.map((r) => 1e-4 / (1e-4 + 0.1 / (r + 1)));

  const mean = new Float64Array(dims);
  let total = 0;
  ranks.forEach((rank, i) => {
    if (rank >= 3000) return;
    total += weight[i];
    for (let j = 0; j < dims; j++) mean[j] += weight[i] * values[i * dims + j];
  });
  for (let j = 0; j < dims; j++) mean[j] /= total;

  return {
    embed(text) {
      const v = new Float64Array(dims);
      for (const word of words(text)) {
        const i = index.get(word);
        if (i === undefined) continue;
        for (let j = 0; j < dims; j++) v[j] += weight[i] * (values[i * dims + j] - mean[j]);
      }
      const length = Math.hypot(...v);
      return length ? v.map((x) => x / length) : v;
    },
    // Single letters are pieces of contractions and codes, not worth reporting.
    unknown: (text) => [...new Set(words(text).filter((w) => w.length > 1 && !index.has(w)))],
  };
}

export const dot = (a: Float64Array, b: Float64Array) => a.reduce((sum, x, i) => sum + x * b[i], 0);

/** Squeeze vectors to two numbers each (principal component analysis), for drawing. */
export function project(vectors: Float64Array[]): [number, number][] {
  const n = vectors.length;
  if (n < 2) return vectors.map(() => [0, 0]);
  const mean = vectors[0].map((_, j) => vectors.reduce((s, v) => s + v[j], 0) / n);
  const centred = vectors.map((v) => v.map((x, j) => x - mean[j]));
  const gram = centred.map((a) => centred.map((b) => dot(a, b)));

  const axes: number[][] = [];
  for (let axis = 0; axis < 2; axis++) {
    let u = gram.map((_, i) => Math.sin(i * 1.7 + axis + 1));
    let size = 0;
    for (let step = 0; step < 200; step++) {
      const next = gram.map((row) => row.reduce((s, x, j) => s + x * u[j], 0));
      for (const done of axes) {
        const along = next.reduce((s, x, i) => s + x * done[i], 0) / (done.reduce((s, x) => s + x * x, 0) || 1);
        next.forEach((x, i) => (next[i] = x - along * done[i]));
      }
      size = Math.hypot(...next);
      if (size < 1e-9) break;
      u = next.map((x) => x / size);
    }
    axes.push(size < 1e-9 ? u.map(() => 0) : u.map((x) => x * Math.sqrt(size)));
  }
  return vectors.map((_, i) => [axes[0][i], axes[1][i]]);
}
