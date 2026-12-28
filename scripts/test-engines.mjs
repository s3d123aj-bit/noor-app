import assert from 'assert';
import fs from 'fs';
import path from 'path';
import { Coordinates, CalculationMethod, PrayerTimes, Madhab } from 'adhan';
import initSqlJs from 'sql.js';

console.log('=== Testing Noor Desktop Core Engines ===');

// 1. Test Prayer Times for Kafr El-Sheikh, Egypt
const coords = new Coordinates(31.1107, 30.9388);
const params = CalculationMethod.Egyptian();
params.madhab = Madhab.Shafi;
const today = new Date();
const pt = new PrayerTimes(coords, today, params);

assert(pt.fajr instanceof Date && !isNaN(pt.fajr.getTime()), 'Fajr must be a valid Date');
assert(pt.sunrise > pt.fajr, 'Sunrise must be after Fajr');
assert(pt.dhuhr > pt.sunrise, 'Dhuhr must be after Sunrise');
assert(pt.asr > pt.dhuhr, 'Asr must be after Dhuhr');
assert(pt.maghrib > pt.asr, 'Maghrib must be after Asr');
assert(pt.isha > pt.maghrib, 'Isha must be after Maghrib');

console.log('✔ Prayer times (Kafr El-Sheikh, Egyptian method) verified:', {
  fajr: pt.fajr.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
  dhuhr: pt.dhuhr.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
  asr: pt.asr.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
  maghrib: pt.maghrib.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
  isha: pt.isha.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
});

// 2. Test Hijri date formatting
const hijri = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
}).format(today);
assert(hijri.length > 4, 'Hijri date must format cleanly');
console.log('✔ Hijri date verified:', hijri);

// 3. Test SQLite (sql.js) persistence
const SQL = await initSqlJs({
  locateFile: () => path.join(process.cwd(), 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm'),
});
const db = new SQL.Database();
db.run(`CREATE TABLE alarms (id TEXT PRIMARY KEY, name TEXT, time TEXT, enabled INTEGER);`);
db.run(`INSERT INTO alarms VALUES ('a1', 'فجر', '05:00', 1);`);
const res = db.exec(`SELECT name, time, enabled FROM alarms WHERE id = 'a1'`);
assert.strictEqual(res[0].values[0][0], 'فجر');
assert.strictEqual(res[0].values[0][1], '05:00');
assert.strictEqual(res[0].values[0][2], 1);
console.log('✔ SQLite (sql.js) alarm CRUD verified');

// 4. Test generated audio & icon assets exist and are non-empty
const requiredAssets = [
  'assets/icon.ico',
  'assets/icon.png',
  'assets/sounds/athan-makkah.wav',
  'assets/sounds/athan-fajr.wav',
  'assets/sounds/alarm-noor.wav',
  'assets/sounds/alarm-chime.wav',
  'assets/sounds/alarm-gentle.wav',
  'assets/sounds/pre-prayer.wav',
];
for (const rel of requiredAssets) {
  const full = path.join(process.cwd(), rel);
  assert(fs.existsSync(full), `Missing asset: ${rel}`);
  assert(fs.statSync(full).size > 100, `Empty asset: ${rel}`);
}
console.log('✔ All 8 icon & WAV sound assets verified');
console.log('=== ALL ENGINE TESTS PASSED ===');
