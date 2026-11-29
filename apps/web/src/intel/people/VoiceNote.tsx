import { useRef, useState } from "react";
import b from "../../ui/button.module.css";
import { css as s } from "./parts";

/** A voice note as the demo keeps it: a name and a size, no audio. */
export interface Voice { name: string; size: number; seconds: number }

/**
 * THE VOICE SEAM. The real service takes the recording over HTTPS and
 * stores the file in the company's own storage. The demo records in
 * the browser, after the consent line is agreed, and keeps only the
 * file's name, its size and its length: the audio is dropped when the
 * note is saved. Where a microphone is not available (or the browser
 * says no) the person can choose an audio file instead.
 */
export interface VoiceCapturePort {
  start(): Promise<void>;
  stop(): Promise<Voice>;
}

class BrowserVoice implements VoiceCapturePort {
  constructor(private readonly day: string) {}

  private rec: MediaRecorder | null = null;
  private chunks: BlobPart[] = [];
  private t0 = 0;

  async start(): Promise<void> {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true });
    this.chunks = [];
    this.rec = new MediaRecorder(stream);
    this.rec.ondataavailable = (e) => this.chunks.push(e.data);
    this.t0 = performance.now();
    this.rec.start();
  }

  stop(): Promise<Voice> {
    const r = this.rec;
    return new Promise((resolve, reject) => {
      if (r === null) { reject(new Error("Not recording")); return; }
      r.onstop = () => {
        r.stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(this.chunks, { type: r.mimeType });
        resolve({ name: `voice-note-${this.day}.webm`, size: blob.size,
        seconds: Math.max(1, Math.round((performance.now() - this.t0) /
          1000)) });
      };
      r.stop();
    });
  }
}

export function VoiceNote(p: { consent: boolean; day: string;
  value: Voice | null;
  onChange(v: Voice | null): void }) {
  const port = useRef<VoiceCapturePort>(new BrowserVoice(p.day));
  const [on, setOn] = useState(false);
  const [say, setSay] = useState("");
  const record = async (): Promise<void> => {
    setSay("");
    try {
      await port.current.start();
      setOn(true);
    } catch {
      setSay("The microphone is not available here. Choose an audio " +
        "file instead.");
    }
  };
  const stop = async (): Promise<void> => {
    setOn(false);
    try { p.onChange(await port.current.stop()); } catch {
      setSay("The recording could not be kept.");
    }
  };
  return (
    <fieldset className={s.card}>
      <legend className={s.cardTitle}>Voice note (optional)</legend>
      <p className={s.muted}>Recorded in this browser after you agree to
        the line above. The demo keeps the file's name and size only.</p>
      {p.value === null ? (
        <div className={s.row}>
          {on ? (
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => { void stop(); }}>Stop recording</button>
          ) : (
            <button type="button" className={`${b.btn} ${b.secondary}`}
              disabled={!p.consent} onClick={() => { void record(); }}>
              Record a voice note</button>)}
          <label className={`${b.btn} ${b.secondary}`}
            aria-disabled={!p.consent}>
            Choose an audio file
            <input type="file" accept="audio/*" disabled={!p.consent}
              className="visually-hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f !== undefined) p.onChange({ name: f.name,
                  size: f.size, seconds: 0 });
              }} />
          </label>
        </div>
      ) : (
        <div className={s.row}>
          <span>{p.value.name}, {Math.round(p.value.size / 1024)} KB</span>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => p.onChange(null)}>Remove</button>
        </div>)}
      {say !== "" && <p role="status">{say}</p>}
    </fieldset>
  );
}
