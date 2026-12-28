"use client";

import { useCallback, useEffect, useState } from "react";

/** The same server as the voice agent. It keeps interviews and voice sessions in ../backend/data. */
export const SERVER = "http://localhost:8001";

/** Loads the page anew, so that nothing of whoever was signed in stays behind. */
export function toSignIn(next = "/") {
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- see above
  window.location.href = `/login?${new URLSearchParams({ next })}`;
}

export async function request(path: string, init?: RequestInit) {
  const response = await fetch(`${SERVER}${path}`, { ...init, credentials: "include" }).catch((cause) => {
    if (init?.signal?.aborted) throw cause;
    throw new Error("Can't reach the server on port 8001. Start it, then try again.");
  });
  if (response.status === 401) toSignIn(window.location.pathname + window.location.search);
  if (!response.ok && response.status !== 404) {
    const { detail } = await response.json().catch(() => ({})); // a sentence, when the server knows what is wrong
    throw new Error(typeof detail === "string" ? detail : `The server answered with an error (${response.status}).`);
  }
  return response;
}

export const postJson = (path: string, body: object, signal?: AbortSignal) =>
  request(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal });

export const messageOf = (cause: unknown) => (cause instanceof Error ? cause.message : String(cause));

const AGAIN_AFTER = 3000;

/** Loads something from the server. `data` is null when there is nothing. While `changing` says so, it keeps asking. */
export function useServer<T>(path: string | null, changing?: (data: T) => boolean) {
  const [state, setState] = useState<{ path?: string; data: T | null; error: string }>({ data: null, error: "" });

  const load = useCallback(async (path: string) => {
    try {
      const response = await request(path);
      return { path, data: response.ok ? ((await response.json()) as T) : null, error: "" };
    } catch (cause) {
      return { path, data: null, error: messageOf(cause) };
    }
  }, []);

  useEffect(() => {
    if (path === null) return;
    let current = true;
    void load(path).then((loaded) => {
      if (current) setState(loaded);
    });
    return () => {
      current = false;
    };
  }, [path, load]);

  useEffect(() => {
    if (path === null || state.path !== path || !state.data || !changing?.(state.data)) return;
    const timer = setTimeout(async () => setState(await load(path)), AGAIN_AFTER);
    return () => clearTimeout(timer);
  }, [path, state, changing, load]);

  const reload = async () => {
    if (path !== null) setState(await load(path));
  };
  return { data: state.data, error: state.error, loading: path !== null && state.path !== path, reload };
}
