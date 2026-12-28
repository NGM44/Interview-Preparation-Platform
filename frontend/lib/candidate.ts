"use client";

/**
 * Everyone is the same sample candidate for now, so that every visitor sees mock interviews, weak answers and an
 * activity log. What is known about them is on the server, in ../backend/data/interviews.db.
 */
const SAMPLE = { id: "25447d22617b45648ee29fd3439667e7" };

/** Which candidate uses this browser. To give every browser its own again, keep the id with createStore from ./store. */
export const candidateStore: { read: () => typeof SAMPLE; useValue: () => typeof SAMPLE; set: (value: typeof SAMPLE) => void } = {
  read: () => SAMPLE,
  useValue: () => SAMPLE,
  set: () => {},
};

export const candidateId = () => SAMPLE.id;
