#!/usr/bin/env node
/**
 * Fails when a real-looking secret assignment is committed.
 * Run locally with `node scripts/check-secrets.mjs`; CI runs the same script.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const EXCLUDED = [
  /\.example$/,
  /(^|\/)tmp-[^/]*\.(mjs|js)$/,
  /\.test\.(mjs|js|ts)$/,
  /\.md$/,
  /package-lock\.json$/,
  /yarn\.lock$/,
  /\.svg$/,
  /\.png$/,
  /\.jpg$/,
];

const PATTERN =
  /\b(SESSION_SECRET|COOKIE_SECRET|MONGODB_URI|ADMIN_PASSWORD|CLOUDINARY_API_SECRET|CLOUDINARY_API_KEY|EMAIL_PASSWORD|PRIVATE_KEY|API_SECRET)\s*=\s*([^\s#'"]{6,})/;

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'coverage', 'backups']);

function walk(directory, collected = []) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.name.startsWith('.') && entry.name !== '.github' && entry.name !== '.env.example') continue;
    if (SKIP_DIRS.has(entry.name)) continue;

    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) walk(full, collected);
    else if (entry.isFile()) collected.push(full.split(path.sep).join('/'));
  }
  return collected;
}

function candidateFiles() {
  try {
    const tracked = execFileSync('git', ['ls-files'], { encoding: 'utf8' })
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    if (tracked.length > 0) return tracked;
  } catch {
    /* not a git checkout */
  }

  // A fresh workspace with no commits still deserves a scan.
  return walk('.');
}

const files = candidateFiles()
  .filter((file) => !EXCLUDED.some((pattern) => pattern.test(file)))
  .filter((file) => statSync(file, { throwIfNoEntry: false })?.isFile());

const findings = [];

for (const file of files) {
  let content;
  try {
    content = readFileSync(file, 'utf8');
  } catch {
    continue;
  }

  content.split('\n').forEach((line, index) => {
    if (line.trimStart().startsWith('#')) return;
    const match = PATTERN.exec(line);
    if (!match) return;

    const value = match[2];
    // Placeholders, env indirection and computed values are fine.
    if (/^(replace|change|your|example|xxx|<|\$\{)/i.test(value)) return;
    if (/[(),;]/.test(value)) return;
    if (value.length < 8) return;

    findings.push(`${file}:${index + 1} ${match[1]}`);
  });
}

if (findings.length > 0) {
  console.error('Possible committed secrets:');
  for (const finding of findings) console.error(`  - ${finding}`);
  console.error('Remove the value, rotate it, and keep it in .env (which is git-ignored).');
  process.exit(1);
}

console.log(`No committed secrets found (${files.length} files scanned).`);
