import fs from 'fs';
import path from 'path';

// Long (~28 s) sounds for phone notifications. Android plays the channel sound
// once, iOS caps notification sounds at 30 s, so the short desktop loops are
// stretched into full-length alarm / Athan tones here.
const outDir = path.resolve(process.cwd(), 'assets', 'sounds');
fs.mkdirSync(outDir, { recursive: true });

function writeWav(file, durationSec, fn) {
  const sampleRate = 22050;
  const n = Math.floor(sampleRate * durationSec);
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + n * 2, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    const v = Math.max(-1, Math.min(1, fn(t, durationSec)));
    buf.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
  }
  fs.writeFileSync(path.join(outDir, file), buf);
}

// Alarm: ascending arpeggio that gets louder over time (gentle start, firm finish)
writeWav('alarm_noor_long.wav', 28, (t, d) => {
  const freqs = [440, 554.37, 659.25, 880];
  const idx = Math.floor((t / 0.3) % freqs.length);
  const lt = t % 0.3;
  const env = Math.min(1, lt / 0.01) * Math.exp(-lt * 7);
  const ramp = 0.35 + 0.65 * Math.min(1, t / (d * 0.6));
  const f = freqs[idx];
  return (Math.sin(2 * Math.PI * f * t) * 0.7 + Math.sin(2 * Math.PI * f * 2 * t) * 0.2) * env * ramp;
});

// Athan-style Hijaz melody, repeated
writeWav('athan_long.wav', 28, (t) => {
  const notes = [1, 1.06, 1.25, 1.33, 1.5, 1.33, 1.25, 1.06, 1];
  const step = 0.75;
  const cycle = notes.length * step + 1.0;
  const ct = t % cycle;
  const idx = Math.floor(ct / step);
  if (idx >= notes.length) return 0;
  const lt = ct - idx * step;
  const env = Math.sin(Math.min(1, lt / 0.08) * (Math.PI / 2)) * Math.exp(-lt * 1.6);
  const f = 293.66 * notes[idx];
  return (Math.sin(2 * Math.PI * f * t) * 0.6 + Math.sin(2 * Math.PI * f * 2 * t) * 0.22) * env * 0.8;
});

console.log('Mobile sounds generated in', outDir);
