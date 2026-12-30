// Creates / updates the native Android project and wires in alarm sounds and
// exact-alarm permissions. Run after `vite build`:  node scripts/prepare-android.mjs
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const root = process.cwd();
const run = (cmd) => execSync(cmd, { stdio: 'inherit', cwd: root });

if (!fs.existsSync(path.join(root, 'android'))) {
  run('npx cap add android');
}
run('npx cap sync android');

// 1. Notification sounds must live in res/raw (lowercase names, no dashes)
const rawDir = path.join(root, 'android', 'app', 'src', 'main', 'res', 'raw');
fs.mkdirSync(rawDir, { recursive: true });
for (const f of ['alarm_noor_long.wav', 'athan_long.wav']) {
  fs.copyFileSync(path.join(root, 'assets', 'sounds', f), path.join(rawDir, f));
}
if (fs.existsSync(path.join(root, 'assets', 'sounds', 'athan-makkah.mp3'))) {
  fs.copyFileSync(
    path.join(root, 'assets', 'sounds', 'athan-makkah.mp3'),
    path.join(rawDir, 'athan_real.mp3')
  );
}

// 1b. Copy Noor mobile icon into Android launcher mipmap folders
const resDir = path.join(root, 'android', 'app', 'src', 'main', 'res');
const iconSrc = path.join(root, 'public', 'assets', 'icon-192.png');
if (fs.existsSync(iconSrc) && fs.existsSync(resDir)) {
  for (const entry of fs.readdirSync(resDir)) {
    if (!entry.startsWith('mipmap-')) continue;
    const mDir = path.join(resDir, entry);
    if (!fs.statSync(mDir).isDirectory()) continue;
    for (const file of fs.readdirSync(mDir)) {
      if (file.startsWith('ic_launcher') && file.endsWith('.png')) {
        fs.copyFileSync(iconSrc, path.join(mDir, file));
      }
    }
  }
}

// 2. Permissions so alarms fire on time while the phone is locked / dozing
const manifestPath = path.join(root, 'android', 'app', 'src', 'main', 'AndroidManifest.xml');
let manifest = fs.readFileSync(manifestPath, 'utf8');
const perms = [
  'android.permission.POST_NOTIFICATIONS',
  'android.permission.SCHEDULE_EXACT_ALARM',
  'android.permission.USE_EXACT_ALARM',
  'android.permission.RECEIVE_BOOT_COMPLETED',
  'android.permission.WAKE_LOCK',
  'android.permission.VIBRATE',
];
for (const p of perms) {
  if (!manifest.includes(p)) {
    manifest = manifest.replace(
      /<manifest([^>]*)>/,
      `<manifest$1>\n    <uses-permission android:name="${p}" />`
    );
  }
}
fs.writeFileSync(manifestPath, manifest);

// 3. Sync Android versionName & versionCode so newer APKs install cleanly over older ones
const gradlePath = path.join(root, 'android', 'app', 'build.gradle');
if (fs.existsSync(gradlePath)) {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const versionName = process.env.APP_VERSION || pkg.version || '1.0.0';
  const versionCode = Number(process.env.APP_VERSION_CODE || 1);
  let gradle = fs.readFileSync(gradlePath, 'utf8');
  gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${versionCode}`);
  gradle = gradle.replace(/versionName\s+"[^"]*"/, `versionName "${versionName}"`);
  fs.writeFileSync(gradlePath, gradle);
  console.log(`Android version synced: ${versionName} (code ${versionCode})`);
}

console.log('Android project ready: android/');
