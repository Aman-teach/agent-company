import { randomBytes, scrypt } from 'node:crypto';
import { promisify } from 'node:util';

const derive = promisify(scrypt);
let password = '';
process.stdin.setEncoding('utf8');
for await (const chunk of process.stdin) password += chunk;
password = password.replace(/\r?\n$/, '');
if (password.length < 12) {
  console.error('Use a password with at least 12 characters.');
  process.exit(1);
}
const salt = randomBytes(16);
const hash = await derive(password, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
console.log(`scrypt$32768$8$1$${salt.toString('base64url')}$${hash.toString('base64url')}`);
