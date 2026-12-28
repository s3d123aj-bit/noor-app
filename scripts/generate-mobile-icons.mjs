import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

const outDir = path.resolve(process.cwd(), 'public', 'assets');
fs.mkdirSync(outDir, { recursive: true });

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

function createMobileIconPng(size, rounded = true) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const cx = size / 2;
  const cy = size / 2;
  const cornerR = rounded ? size * 0.22 : 0;

  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0;
    for (let x = 0; x < size; x++) {
      const idx = rowStart + 1 + x * 4;
      // Check rounded rect mask
      let inside = true;
      if (cornerR > 0) {
        const rx = Math.max(0, Math.abs(x - cx) - (size / 2 - cornerR));
        const ry = Math.max(0, Math.abs(y - cy) - (size / 2 - cornerR));
        inside = rx * rx + ry * ry <= cornerR * cornerR;
      }

      if (!inside) {
        raw[idx] = 0; raw[idx + 1] = 0; raw[idx + 2] = 0; raw[idx + 3] = 0;
        continue;
      }

      // Rich deep navy -> emerald diagonal gradient background
      const nx = x / size;
      const ny = y / size;
      const grad = Math.min(1, Math.max(0, nx * 0.35 + ny * 0.65));
      let r = Math.round(6 + grad * 10);
      let g = Math.round(18 + grad * 112);
      let b = Math.round(42 + grad * 60);

      // Subtle golden ambient glow near center
      const dCenter = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2) / size;
      const glow = Math.max(0, 1 - dCenter * 2.2);
      r = Math.min(255, Math.round(r + glow * 28));
      g = Math.min(255, Math.round(g + glow * 35));
      b = Math.min(255, Math.round(b + glow * 16));

      // Subtle inner ring accent
      const ringDist = Math.abs(dCenter - 0.39);
      if (ringDist < 0.008) {
        r = Math.min(255, r + 40);
        g = Math.min(255, g + 80);
        b = Math.min(255, b + 50);
      }

      // Sharp golden crescent
      const d1 = Math.sqrt((x - (cx - size * 0.02)) ** 2 + (y - cy) ** 2);
      const d2 = Math.sqrt((x - (cx + size * 0.085)) ** 2 + (y - (cy - size * 0.045)) ** 2);
      const inCrescent = d1 <= size * 0.255 && d2 > size * 0.215;

      // Small 4-point star next to crescent
      const sx = x - (cx + size * 0.14);
      const sy = y - (cy - size * 0.11);
      const starR = size * 0.055;
      const inStar = (Math.abs(sx) + Math.abs(sy) <= starR * 0.72) && (Math.abs(sx * sy) <= starR * starR * 0.06 || Math.abs(sx) < starR * 0.22 || Math.abs(sy) < starR * 0.22);

      if (inCrescent || inStar) {
        const shine = Math.max(0, 1 - dCenter * 1.4);
        r = Math.min(255, Math.round(245 + shine * 10));
        g = Math.min(255, Math.round(182 + shine * 36));
        b = Math.min(255, Math.round(32 + shine * 40));
      }

      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
      raw[idx + 3] = 255;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const idat = zlib.deflateSync(raw);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

fs.writeFileSync(path.join(outDir, 'icon-192.png'), createMobileIconPng(192, false));
fs.writeFileSync(path.join(outDir, 'icon-512.png'), createMobileIconPng(512, false));
fs.writeFileSync(path.join(outDir, 'apple-touch-icon.png'), createMobileIconPng(180, false));
fs.writeFileSync(path.join(outDir, 'icon.png'), createMobileIconPng(512, true));

console.log('Mobile icons generated in', outDir);
