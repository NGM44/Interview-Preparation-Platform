"use client";

import { useEffect, useState } from "react";
import { makeEmbedder, type Embedder, type WordVectors } from "./embed";

declare global {
  interface Window {
    WORD_VECTORS?: WordVectors;
  }
}

let loading: Promise<Embedder> | null = null;

function load(): Promise<Embedder> {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "/labs/chunking/vectors.js"; // shared with the chunking lab
    script.onload = () => (window.WORD_VECTORS ? resolve(makeEmbedder(window.WORD_VECTORS)) : reject());
    script.onerror = () => {
      loading = null; // allow another try
      reject();
    };
    document.head.append(script);
  });
  return loading;
}

export function useEmbedder() {
  const [state, setState] = useState<{ embedder: Embedder | null; failed: boolean }>({ embedder: null, failed: false });
  useEffect(() => {
    let live = true;
    load().then(
      (embedder) => live && setState({ embedder, failed: false }),
      () => live && setState({ embedder: null, failed: true }),
    );
    return () => {
      live = false;
    };
  }, []);
  return state;
}
