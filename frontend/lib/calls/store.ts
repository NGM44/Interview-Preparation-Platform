/** Saved calls: one JSON file per call in data/calls, written as the call goes, so nothing is lost if the app stops. */

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { Log } from "./agent";
import type { CallRecord, LogLine } from "./types";

const dir = () => path.join(process.cwd(), "data", "calls");
const ID = /^\d{8}-\d{6}-\d{3}$/;

/** Sorts by time, e.g. 20261225-101500-123. */
export function newId(now = new Date()): string {
  const d = now.toISOString().replace(/\D/g, "");
  return `${d.slice(0, 8)}-${d.slice(8, 14)}-${d.slice(14, 17)}`;
}

export class CallLog implements Log {
  private readonly t0 = Date.now();

  constructor(readonly record: CallRecord) {}

  event(line: LogLine): void {
    this.record.events.push({ t: Math.round((Date.now() - this.t0) / 100) / 10, ...line });
    this.save();
  }

  update(fields: Partial<CallRecord>): void {
    Object.assign(this.record, fields);
    this.save();
  }

  private save(): void {
    mkdirSync(dir(), { recursive: true });
    const file = path.join(dir(), `${this.record.id}.json`);
    writeFileSync(`${file}.tmp`, JSON.stringify(this.record, null, 1));
    renameSync(`${file}.tmp`, file); // a reader never sees a half-written file
  }
}

export function loadCall(id: string): CallRecord | null {
  const file = path.join(dir(), `${id}.json`);
  return ID.test(id) && existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : null;
}
