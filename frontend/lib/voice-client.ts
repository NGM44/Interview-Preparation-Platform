import { candidateId } from "./candidate";

const SERVER = "ws://localhost:8001/ws";
const SAMPLE_RATE = 24000;

export type Source = { title: string; url: string };

/** How well an answer covered one key point. */
export type Mark = "full" | "partly" | "missing";

/** Where a practice session is. Shown when the learner hears it. */
export type PracticeEvent = {
  type: "practice";
  stage: "explaining" | "asking" | "finished";
  part?: string;
  question?: string;
  /** How the last answer covered each key point. */
  marks?: Mark[];
  score?: number;
  passed?: boolean;
  /** Whether the key points have been given. */
  revealed?: boolean;
};

/** Where a mock interview is. The scores stay hidden until it is over. */
export type InterviewEvent =
  | { type: "interview"; stage: "asking"; number: number; total: number; topic: string; question: string }
  | { type: "interview"; stage: "finished" };

export type VoiceEvent =
  | { type: "ready" | "interrupt" | "agent_done" }
  | { type: "user" | "agent"; text: string }
  /** The last exchange is being done again, because the user was only pausing. */
  | { type: "again" }
  /** Web pages the agent used. */
  | { type: "sources"; sources: Source[] }
  | PracticeEvent
  | InterviewEvent
  | { type: "error"; message: string }
  | { type: "speaking"; active: boolean }
  | { type: "closed" };

/** The lesson being read, given to the agent so it can answer questions about it. */
export type Page = { title: string; text: string };

/** What the server needs before the conversation starts. The kind picks the agent. */
export type Opening = { kind: "page" | "practice" | "interview"; data: object };

/**
 * Connects the microphone and speaker to the voice server until `signal` is aborted. Returns a function that sends the
 * agent a changed setting.
 */
export async function startCall(emit: (event: VoiceEvent) => void, signal: AbortSignal, opening?: Opening) {
  const context = new AudioContext({ sampleRate: SAMPLE_RATE, latencyHint: "interactive" });
  signal.addEventListener("abort", () => context.close());

  const [microphone] = await Promise.all([
    navigator.mediaDevices.getUserMedia({
      // Echo cancellation keeps the agent from hearing (and interrupting) itself.
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    }),
    context.audioWorklet.addModule("/audio-worklets.js"),
    context.resume(),
  ]);
  const releaseMicrophone = () => microphone.getTracks().forEach((track) => track.stop());
  if (signal.aborted) {
    releaseMicrophone();
    return;
  }
  signal.addEventListener("abort", releaseMicrophone);

  const player = new AudioWorkletNode(context, "player", { outputChannelCount: [1] });
  player.connect(context.destination);
  player.port.onmessage = ({ data }) => emit({ type: "speaking", active: data === "started" });

  const socket = new WebSocket(`${SERVER}?${opening ? `${opening.kind}&` : ""}candidate=${candidateId()}`);
  socket.binaryType = "arraybuffer";
  if (opening) socket.onopen = () => socket.send(JSON.stringify(opening.data));
  signal.addEventListener("abort", () => socket.close());

  socket.onmessage = ({ data }) => {
    if (signal.aborted) return;
    if (data instanceof ArrayBuffer) return player.port.postMessage(data, [data]);

    const event: VoiceEvent = JSON.parse(data);
    if (event.type === "interrupt") player.port.postMessage("flush");
    if (event.type === "agent_done") player.port.postMessage("end");
    if (event.type === "ready") {
      const recorder = new AudioWorkletNode(context, "microphone", { numberOfOutputs: 0 });
      recorder.port.onmessage = ({ data: frame }) => {
        if (socket.readyState === WebSocket.OPEN) socket.send(frame);
      };
      context.createMediaStreamSource(microphone).connect(recorder);
    }
    emit(event);
  };
  socket.onerror = () => {
    if (!signal.aborted) emit({ type: "error", message: "Can't reach the voice server on port 8001." });
  };
  socket.onclose = () => {
    if (!signal.aborted) emit({ type: "closed" });
  };

  return (settings: object) => {
    if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(settings));
  };
}
