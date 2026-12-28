// Runs on the browser's audio thread, so a busy page can't make the sound stutter.

const FRAME = 960; // 40 ms at 24 kHz
const PREBUFFER = 2400; // 100 ms, absorbs uneven network delivery
const FADE = 240; // 10 ms, avoids a click when speech is cut off

/** Turns microphone audio into PCM16 frames. */
class Microphone extends AudioWorkletProcessor {
  frame = new Int16Array(FRAME);
  length = 0;

  process([input]) {
    for (const sample of input[0] ?? []) {
      const s = Math.max(-1, Math.min(1, sample));
      this.frame[this.length++] = s < 0 ? s * 0x8000 : s * 0x7fff;
      if (this.length === FRAME) {
        this.port.postMessage(this.frame.buffer, [this.frame.buffer]);
        this.frame = new Int16Array(FRAME);
        this.length = 0;
      }
    }
    return true;
  }
}

/** Plays PCM16 chunks back to back. Accepts an ArrayBuffer, "end" or "flush". */
class Player extends AudioWorkletProcessor {
  chunks = [];
  offset = 0; // position inside chunks[0]
  buffered = 0; // samples waiting to be played
  flowing = false; // false while the prebuffer fills
  ended = true; // the whole reply has arrived
  active = false; // a reply is being played
  fade = 0; // samples left in the fade-out

  constructor() {
    super();
    this.port.onmessage = ({ data }) => {
      if (data === "end") {
        this.ended = true;
        if (!this.buffered) this.finish();
      } else if (data === "flush") {
        if (this.flowing) this.fade = FADE;
        else this.finish();
      } else {
        const chunk = new Int16Array(data);
        this.chunks.push(chunk);
        this.buffered += chunk.length;
        this.ended = false;
      }
    };
  }

  finish() {
    this.chunks = [];
    this.offset = this.buffered = this.fade = 0;
    this.flowing = this.active = false;
    this.port.postMessage("finished");
  }

  process(_, [[out]]) {
    if (!this.flowing) {
      if (!this.buffered || (this.buffered < PREBUFFER && !this.ended)) return true;
      this.flowing = true;
      if (!this.active) {
        this.active = true;
        this.port.postMessage("started");
      }
    }

    for (let i = 0; i < out.length; i++) {
      if (!this.buffered) {
        if (this.ended || this.fade) this.finish();
        else this.flowing = false; // ran dry mid-reply: refill the prebuffer first
        break;
      }
      let sample = this.chunks[0][this.offset++] / 0x8000;
      this.buffered--;
      if (this.offset === this.chunks[0].length) {
        this.chunks.shift();
        this.offset = 0;
      }
      if (this.fade) {
        sample *= this.fade / FADE;
        if (--this.fade === 0) {
          out[i] = sample;
          this.finish();
          break;
        }
      }
      out[i] = sample;
    }
    return true;
  }
}

registerProcessor("microphone", Microphone);
registerProcessor("player", Player);
