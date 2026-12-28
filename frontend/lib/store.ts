"use client";

import { useSyncExternalStore } from "react";

/** A small state object kept in localStorage and shared between tabs. */
export function createStore<T extends object>(key: string, initial: T) {
  let state: T | null = null;
  const listeners = new Set<() => void>();

  const read = (): T => {
    if (state) return state;
    try {
      state = { ...initial, ...JSON.parse(localStorage.getItem(key) ?? "{}") };
    } catch {
      state = initial;
    }
    return state as T;
  };

  const set = (patch: Partial<T>) => {
    state = { ...read(), ...patch };
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      // Storage can be blocked or full. The state then lasts for this visit only.
    }
    listeners.forEach((notify) => notify());
  };

  const subscribe = (notify: () => void) => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== key && e.key !== null) return;
      state = null; // changed in another tab
      notify();
    };
    listeners.add(notify);
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(notify);
      window.removeEventListener("storage", onStorage);
    };
  };

  const useValue = () => useSyncExternalStore(subscribe, read, () => initial);
  return { read, set, useValue };
}

const never = () => () => {};

/** False in the prerendered page, true once saved state can be read. */
export const useHydrated = () => useSyncExternalStore(never, () => true, () => false);
