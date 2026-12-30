import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const outDir = path.join(root, 'ota-dist');

if (!fs.existsSync(distDir)) {
  throw new Error('dist/ not found. Run vite build first.');
}

const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const version = process.env.OTA_VERSION || pkg.version || '1.2.1';
const downloadUrl =
  process.env.OTA_URL ||
  `https://github.com/s3d123aj-bit/noor-app/releases/download/v${version}/noor-bundle.zip`;
const notes =
  process.env.OTA_NOTES || 'تحديث جديد لتطبيق نور — الأذكار الشاملة والمسبحة الإلكترونية وأصوات الأذان الحقيقية.';

// Pure Node.js POSIX ZIP builder (GUARANTEED forward slashes '/' for Android CapgoUpdater)
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function collectFiles(dir, base = '') {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'ota' && base === '') continue; // never nest ota/
    const full = path.join(dir, entry.name);
    const rel = base ? `${base}/${entry.name}` : entry.name; // ALWAYS forward slash
    if (entry.isDirectory()) {
      results.push(...collectFiles(full, rel));
    } else if (entry.isFile()) {
      results.push({ full, name: rel });
    }
  }
  return results;
}

function createPosixZip(files) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const file of files) {
    const data = fs.readFileSync(file.full);
    const nameBuf = Buffer.from(file.name, 'utf8');
    if (file.name.includes('\\')) {
      throw new Error(`Backslash detected in ZIP entry: ${file.name}`);
    }
    const compressed = zlib.deflateRawSync(data);
    const crc = crc32(data);

    // Local file header (30 bytes + name)
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0);
    lh.writeUInt16LE(20, 4); // version needed
    lh.writeUInt16LE(0x0800, 6); // UTF-8 flag
    lh.writeUInt16LE(8, 8); // deflate
    lh.writeUInt16LE(0, 10); // mod time
    lh.writeUInt16LE(0, 12); // mod date
    lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(compressed.length, 18);
    lh.writeUInt32LE(data.length, 22);
    lh.writeUInt16LE(nameBuf.length, 26);
    lh.writeUInt16LE(0, 28);

    localParts.push(lh, nameBuf, compressed);

    // Central directory header (46 bytes + name)
    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0);
    ch.writeUInt16LE(20, 4); // version made by
    ch.writeUInt16LE(20, 6); // version needed
    ch.writeUInt16LE(0x0800, 8); // UTF-8 flag
    ch.writeUInt16LE(8, 10); // deflate
    ch.writeUInt16LE(0, 12);
    ch.writeUInt16LE(0, 14);
    ch.writeUInt32LE(crc, 16);
    ch.writeUInt32LE(compressed.length, 20);
    ch.writeUInt32LE(data.length, 24);
    ch.writeUInt16LE(nameBuf.length, 28);
    ch.writeUInt16LE(0, 30);
    ch.writeUInt16LE(0, 32);
    ch.writeUInt16LE(0, 34);
    ch.writeUInt16LE(0, 36);
    ch.writeUInt32LE(0, 38);
    ch.writeUInt32LE(offset, 42);

    centralParts.push(ch, nameBuf);
    offset += lh.length + nameBuf.length + compressed.length;
  }

  const centralBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralBuf, eocd]);
}

fs.mkdirSync(outDir, { recursive: true });
const files = collectFiles(distDir);
const zipBuf = createPosixZip(files);
const zipPath = path.join(outDir, 'noor-bundle.zip');
fs.writeFileSync(zipPath, zipBuf);

// Verify zero backslashes & index.html exists at root
const hasIndex = files.some((f) => f.name === 'index.html');
const anyBackslash = files.some((f) => f.name.includes('\\'));
if (!hasIndex || anyBackslash) {
  throw new Error(`Invalid OTA bundle: hasIndex=${hasIndex}, anyBackslash=${anyBackslash}`);
}

const sha256 = crypto.createHash('sha256').update(zipBuf).digest('hex');

const manifest = {
  version,
  url: downloadUrl,
  sha256,
  sizeBytes: zipBuf.length,
  notes,
  updatedAt: new Date().toISOString(),
};

fs.writeFileSync(path.join(outDir, 'version.json'), JSON.stringify(manifest, null, 2));

console.log(`POSIX OTA bundle ready: v${version} (${files.length} files, ${(zipBuf.length / 1024 / 1024).toFixed(2)} MB) sha256=${sha256.slice(0, 12)}...`);
console.log('Sample entries:', files.slice(0, 6).map((f) => f.name));
