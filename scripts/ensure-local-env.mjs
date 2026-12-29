import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

const envPath = new URL('../.env', import.meta.url);
const examplePath = new URL('../.env.example', import.meta.url);

let content = existsSync(envPath) ? readFileSync(envPath, 'utf8') : readFileSync(examplePath, 'utf8');

function valueOf(key) {
  const match = content.match(new RegExp(`^${key}=(.*)$`, 'm'));
  return match ? match[1].trim().replace(/^['"]|['"]$/g, '') : '';
}

function setValue(key, value) {
  const line = `${key}="${value}"`;
  if (new RegExp(`^${key}=.*$`, 'm').test(content)) {
    content = content.replace(new RegExp(`^${key}=.*$`, 'm'), line);
  } else {
    content = `${content.trimEnd()}\n${line}\n`;
  }
}

function usableSecret(value) {
  return value.length >= 32 && !value.includes('replace-with');
}

if (!valueOf('DATABASE_URL')) setValue('DATABASE_URL', 'file:./dev.db');
if (!usableSecret(valueOf('AGENT_COMPANY_SESSION_SECRET'))) {
  setValue('AGENT_COMPANY_SESSION_SECRET', randomBytes(32).toString('base64url'));
}
if (!usableSecret(valueOf('MAX_BRIDGE_SECRET'))) {
  setValue('MAX_BRIDGE_SECRET', randomBytes(32).toString('base64url'));
}

writeFileSync(envPath, content.endsWith('\n') ? content : `${content}\n`, { mode: 0o600 });
console.log('Local .env ready. First account is created on /login; no default password was set.');
