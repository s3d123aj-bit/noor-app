import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

const assetsDir = path.resolve(process.cwd(), 'assets');
const soundsDir = path.join(assetsDir, 'sounds');
fs.mkdirSync(soundsDir, { recursive: true });

// 1. Generate a clean 64x64 PNG and wrap it into a valid Windows .ico file
function createPng(size = 64) {
  const width = size;
  const height = size;
  const raw = Buffer.alloc((width * 4 + 1) * height);

  const cx = width / 2;
  const cy = height / 2;
  const rOuter = width * 0.44;

  for (let y = 0; y < height; y++) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0; // filter type 0
    for (let x = 0; x < width; x++) {
      const idx = rowStart + 1 + x * 4;
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // Rounded square / circular emerald badge with golden crescent
      if (dist <= rOuter) {
        // Crescent mask: circle at (cx-2, cy) minus offset circle at (cx+5, cy-4)
        const d1 = Math.sqrt((dx + 2) ** 2 + dy ** 2);
        const d2 = Math.sqrt((dx - 5) ** 2 + (dy + 3) ** 2);
        const inCrescent = d1 <= width * 0.25 && d2 > width * 0.21;

        if (inCrescent) {
          // Warm gold crescent
          raw[idx] = 251;
          raw[idx + 1] = 191;
          raw[idx + 2] = 36;
          raw[idx + 3] = 255;
        } else {
          // Deep navy-emerald gradient
          const t = y / height;
          raw[idx] = Math.round(9 + t * 7);
          raw[idx + 1] = Math.round(24 + t * 65);
          raw[idx + 2] = Math.round(45 + t * 45);
          raw[idx + 3] = 255;
        }
      } else {
        raw[idx] = 0;
        raw[idx + 1] = 0;
        raw[idx + 2] = 0;
        raw[idx + 3] = 0;
      }
    }
  }

  function crc32(buf) {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
      c ^= buf[i];
      for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
    return (c ^ 0xffffffff) >>> 0;
  }

  function chunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const t = Buffer.from(type, 'ascii');
    const crcBuf = Buffer.concat([t, data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(crcBuf), 0);
    return Buffer.concat([len, t, data, crc]);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(raw);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function pngToIco(pngBuf, size = 64) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // ICO type
  header.writeUInt16LE(1, 4); // 1 image

  const entry = Buffer.alloc(16);
  entry[0] = size === 256 ? 0 : size;
  entry[1] = size === 256 ? 0 : size;
  entry[2] = 0;
  entry[3] = 0;
  entry.writeUInt16LE(1, 4); // planes
  entry.writeUInt16LE(32, 6); // bpp
  entry.writeUInt32LE(pngBuf.length, 8);
  entry.writeUInt32LE(22, 12); // offset

  return Buffer.concat([header, entry, pngBuf]);
}

const png64 = createPng(64);
const png256 = createPng(256);
fs.writeFileSync(path.join(assetsDir, 'icon.png'), png256);
fs.writeFileSync(path.join(assetsDir, 'icon.ico'), pngToIco(png256, 256));

// 2. Generate clean, pleasant WAV sound files
function writeWav(filePath, durationSec, sampleFn) {
  const sampleRate = 22050;
  const numSamples = Math.floor(sampleRate * durationSec);
  const dataSize = numSamples * 2;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(1, 22); // Mono
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const val = Math.max(-1, Math.min(1, sampleFn(t, durationSec)));
    buffer.writeInt16LE(Math.round(val * 32767), 44 + i * 2);
  }
  fs.writeFileSync(filePath, buffer);
}

// Melodic Hijaz-inspired chime for Athan
function hijazPhrase(t, dur, baseFreq = 293.66) {
  // D4, Eb4, F#4, G4, A4, F#4, Eb4, D4
  const notes = [1, 1.06, 1.25, 1.33, 1.5, 1.25, 1.06, 1];
  const step = dur / notes.length;
  const idx = Math.min(notes.length - 1, Math.floor(t / step));
  const localT = t - idx * step;
  const env = Math.sin(Math.min(1, localT / 0.08) * (Math.PI / 2)) * Math.exp(-localT * 2.2);
  const f = baseFreq * notes[idx];
  return (Math.sin(2 * Math.PI * f * t) * 0.6 + Math.sin(2 * Math.PI * f * 2 * t) * 0.25) * env * 0.7;
}

writeWav(path.join(soundsDir, 'athan-makkah.wav'), 6.0, (t, d) => hijazPhrase(t, d, 293.66));
writeWav(path.join(soundsDir, 'athan-fajr.wav'), 6.0, (t, d) => hijazPhrase(t, d, 261.63));

// Alarm: Noor (warm ascending arpeggio)
writeWav(path.join(soundsDir, 'alarm-noor.wav'), 2.4, (t) => {
  const freqs = [440, 554.37, 659.25, 880];
  const idx = Math.floor((t / 0.6) % freqs.length);
  const lt = t % 0.6;
  const env = Math.min(1, lt / 0.02) * Math.exp(-lt * 4.5);
  const f = freqs[idx];
  return (Math.sin(2 * Math.PI * f * t) * 0.65 + Math.sin(2 * Math.PI * f * 1.5 * t) * 0.2) * env * 0.7;
});

// Alarm: Classic Chime
writeWav(path.join(soundsDir, 'alarm-chime.wav'), 2.0, (t) => {
  const pulse = (t % 0.5) < 0.22 ? 1 : 0;
  const lt = t % 0.5;
  const env = pulse * Math.exp(-lt * 6);
  return (Math.sin(2 * Math.PI * 880 * t) + 0.4 * Math.sin(2 * Math.PI * 1320 * t)) * env * 0.55;
});

// Alarm: Gentle Dawn
writeWav(path.join(soundsDir, 'alarm-gentle.wav'), 3.0, (t, d) => {
  const env = Math.sin((t / d) * Math.PI);
  return (Math.sin(2 * Math.PI * 392 * t) * 0.5 + Math.sin(2 * Math.PI * 587.33 * t) * 0.3) * env * 0.55;
});

// Pre-prayer soft notification ding
writeWav(path.join(soundsDir, 'pre-prayer.wav'), 1.2, (t) => {
  const env = Math.exp(-t * 3.5);
  return (Math.sin(2 * Math.PI * 659.25 * t) * 0.6 + Math.sin(2 * Math.PI * 987.77 * t) * 0.3) * env * 0.6;
});

console.log('Assets generated successfully in', assetsDir);
