import { execSync } from 'child_process';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const outDir = path.join(root, 'public', 'ota');
const distOtaDir = path.join(distDir, 'ota');

if (!fs.existsSync(distDir)) {
  throw new Error('dist/ not found. Run vite build first.');
}

const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const version = process.env.OTA_VERSION || pkg.version || '1.1.0';
const notes =
  process.env.OTA_NOTES || 'تحديث جديد لتطبيق نور — تحسينات في الأداء وأصوات الأذان.';

// Stage dist/ without ota/ folder so the zip never nests itself
const stageDir = path.join(root, '.ota-stage');
fs.rmSync(stageDir, { recursive: true, force: true });
fs.cpSync(distDir, stageDir, {
  recursive: true,
  filter: (src) => !src.includes(`${path.sep}ota${path.sep}`) && !src.endsWith(`${path.sep}ota`),
});

fs.mkdirSync(outDir, { recursive: true });
const zipPath = path.join(outDir, 'noor-bundle.zip');
if (fs.existsSync(zipPath)) fs.rmSync(zipPath);

if (process.platform === 'win32') {
  execSync(
    `powershell -NoProfile -Command "Compress-Archive -Path '${stageDir}\\*' -DestinationPath '${zipPath}' -Force"`,
    { stdio: 'inherit' }
  );
} else {
  execSync(`zip -r "${zipPath}" .`, { cwd: stageDir, stdio: 'inherit' });
}

fs.rmSync(stageDir, { recursive: true, force: true });

const zipBuf = fs.readFileSync(zipPath);
const sha256 = crypto.createHash('sha256').update(zipBuf).digest('hex');

const manifest = {
  version,
  url: 'https://noor-desktop.vercel.app/ota/noor-bundle.zip',
  sha256,
  sizeBytes: zipBuf.length,
  notes,
  updatedAt: new Date().toISOString(),
};

fs.writeFileSync(path.join(outDir, 'version.json'), JSON.stringify(manifest, null, 2));

// Also mirror into dist/ota/ for immediate deployment
fs.mkdirSync(distOtaDir, { recursive: true });
fs.copyFileSync(zipPath, path.join(distOtaDir, 'noor-bundle.zip'));
fs.writeFileSync(path.join(distOtaDir, 'version.json'), JSON.stringify(manifest, null, 2));

console.log(`OTA bundle ready: v${version} (${(zipBuf.length / 1024 / 1024).toFixed(2)} MB) sha256=${sha256.slice(0, 12)}...`);
