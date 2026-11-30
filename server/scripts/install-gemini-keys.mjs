// Reads the repo-root "API KEYS" notes file and writes both Gemini keys into
// server/.env as GEMINI_API_KEY / GEMINI_API_KEY_2 (and fills OPENROUTER_API_KEY
// if it is blank). Prints only masked fingerprints, never the key material.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const keysFile = new URL('../../API KEYS', import.meta.url);
const envFile = new URL('../.env', import.meta.url);

const tokenOn = (line) => {
  const match = line.match(/(AQ\.[A-Za-z0-9._-]+|AIza[A-Za-z0-9._-]+|sk-or-v1-[A-Za-z0-9._-]+)/);
  return match ? match[1] : null;
};

const linesIn = readFileSync(keysFile, 'utf8').split(/\r?\n/);
const gemini = [];
let openrouter = null;
for (const line of linesIn) {
  const token = tokenOn(line);
  if (!token) continue;
  if (/gemini/i.test(line)) gemini.push(token);
  else if (token.startsWith('sk-or-')) openrouter = token;
}

const keys = [...new Set(gemini)];
if (keys.length === 0) throw new Error('No Gemini keys found in API KEYS');

const env = existsSync(envFile) ? readFileSync(envFile, 'utf8') : '';
const lines = env.split(/\r?\n/).filter((line) => line.trim() !== '');

const readVar = (name) => {
  const hit = lines.find((line) => line.startsWith(`${name}=`));
  return hit ? hit.slice(name.length + 1).trim() : '';
};
const setVar = (name, value) => {
  const index = lines.findIndex((line) => line.startsWith(`${name}=`));
  const next = `${name}=${value}`;
  if (index >= 0) lines[index] = next;
  else lines.push(next);
};

setVar('GEMINI_API_KEY', keys[0]);
if (keys[1]) setVar('GEMINI_API_KEY_2', keys[1]);
if (openrouter && !readVar('OPENROUTER_API_KEY')) setVar('OPENROUTER_API_KEY', openrouter);
writeFileSync(envFile, `${lines.join('\n')}\n`);

const mask = (key) => `${key.slice(0, 6)}…${key.slice(-4)} (${key.length} chars)`;
console.log(`gemini keys in server/.env: ${keys.slice(0, 2).map(mask).join(' + ')}`);
console.log(`openrouter: ${readVar('OPENROUTER_API_KEY') ? 'set' : 'missing'}`);
