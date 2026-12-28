"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Shows public/labs/chunking/index.html, which is kept exactly as published.
 * Theme, colours and height are handed over from here, so that file can be
 * replaced with a newer version without editing it.
 */
const FIT = `
  header{background:none;color:var(--ink);padding-top:0!important}
  header h1,header p{display:none}
  .band{padding-inline:0}
  .tabs button{background:var(--panel)}
  .tabs button:hover{color:var(--ink)}
  header .tabs{border-bottom:2px solid var(--ink);gap:2px}
  header .tabs button[aria-selected=true]{background:var(--ink);color:var(--bg)}
  .ask{padding-inline:clamp(16px,2.5vw,32px);border-radius:14px}
  .ask .plain{background:var(--bg)}
  @media(max-width:600px){header .tabs{border:0;padding-bottom:0}}
`;
const COLOURS = { "--bg": "--bg", "--ink": "--text", "--soft": "--muted", "--line": "--line", "--panel": "--surface" };

export function ChunkingLab() {
  const frame = useRef<HTMLIFrameElement>(null);
  const cleanup = useRef<() => void>(undefined);
  const [height, setHeight] = useState<number | null>(null);

  useEffect(() => () => cleanup.current?.(), []);

  const onLoad = () => {
    cleanup.current?.();
    const inner = frame.current?.contentDocument;
    if (!inner?.body) return;
    const outer = document.documentElement;

    const style = inner.createElement("style");
    style.textContent = FIT;
    inner.head.append(style);

    const matchTheme = () => {
      const colours = getComputedStyle(outer);
      inner.documentElement.dataset.theme = outer.dataset.theme;
      for (const [name, from] of Object.entries(COLOURS)) inner.documentElement.style.setProperty(name, colours.getPropertyValue(from));
    };
    matchTheme();
    const theme = new MutationObserver(matchTheme);
    theme.observe(outer, { attributeFilter: ["data-theme"] });

    const fit = () => setHeight(Math.ceil(inner.body.getBoundingClientRect().height));
    const size = new ResizeObserver(fit);
    size.observe(inner.body);
    fit();

    // Keep the search shortcut working while focus is inside the frame.
    inner.addEventListener("keydown", (e) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "k") return;
      e.preventDefault();
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true }));
    });

    cleanup.current = () => {
      theme.disconnect();
      size.disconnect();
    };
  };

  return (
    <>
      {height === null && <p className="text-muted">Loading the lab…</p>}
      <iframe
        ref={(node) => {
          frame.current = node;
          // Set here, not in the markup, so the load event cannot fire before React is listening.
          if (node && !node.getAttribute("src")) node.src = "/labs/chunking/index.html";
        }}
        onLoad={onLoad}
        title="Chunking lab"
        className={`block w-full border-0 ${height === null ? "invisible" : ""}`}
        style={{ height: height ?? 0 }}
      />
    </>
  );
}
