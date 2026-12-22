import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        args[key] = true;
      } else {
        args[key] = next;
        i += 1;
      }
    }
  }
  return args;
}

function formatBytes(bytes) {
  const mb = (bytes / (1024 * 1024)).toFixed(2);
  return `${mb} MB (${bytes.toLocaleString('en-US')} bytes)`;
}

function fail(msg) {
  console.error(`Error: ${msg}`);
  process.exit(1);
}

const args = parseArgs(process.argv.slice(2));

if (args.help || !args.apk || !args.version || !args.versionCode) {
  console.log(
    [
      'Usage:',
      '  node scripts/make-version-json.mjs \\',
      '    --apk path/to/movegrades-v1.0.1.apk \\',
      '    --version 1.0.1 \\',
      '    --versionCode 2 \\',
      '    --url https://github.com/rishuwrites/movegrades/releases/download/v1.0.1/movegrades-v1.0.1.apk \\',
      '    --notes "Release notes here" \\',
      '    [--out public/version.json]',
    ].join('\n'),
  );
  process.exit(args.help ? 0 : 1);
}

const apkPath = path.resolve(String(args.apk));
if (!fs.existsSync(apkPath)) {
  fail(`APK file not found: ${apkPath}`);
}

const version = String(args.version).trim();
if (!/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(version)) {
  fail(`Invalid --version (expected semver like 1.0.1): ${version}`);
}

const versionCode = Number(args.versionCode);
if (!Number.isInteger(versionCode) || versionCode < 1) {
  fail(`Invalid --versionCode (expected positive integer): ${args.versionCode}`);
}

const apkUrl =
  String(args.url || '').trim() ||
  `https://github.com/rishuwrites/movegrades/releases/download/v${version}/movegrades-v${version}.apk`;

let parsedUrl;
try {
  parsedUrl = new URL(apkUrl);
} catch {
  fail(`Invalid --url: ${apkUrl}`);
}
if (parsedUrl.protocol !== 'https:') {
  fail(`--url must use https:// (got ${parsedUrl.protocol})`);
}

const notes = String(args.notes || `MoveGrades v${version}`).trim();
const outPath = path.resolve(String(args.out || 'public/version.json'));

const data = fs.readFileSync(apkPath);
const sha256 = crypto.createHash('sha256').update(data).digest('hex');

const manifest = {
  version,
  versionCode,
  apkUrl,
  apkSize: formatBytes(data.length),
  sha256,
  notes,
};

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

console.log(`Wrote ${outPath}`);
console.log(JSON.stringify(manifest, null, 2));
