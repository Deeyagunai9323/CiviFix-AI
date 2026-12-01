// Local development only. Never use real municipal credentials in this setup.
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { pbkdf2Sync, randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
let muted = false;
const output = new Writable({write(chunk,enc,cb){ if(!muted) process.stdout.write(chunk,enc); cb(); }});
const rl = createInterface({input:process.stdin,output,terminal:Boolean(process.stdin.isTTY)});
async function secret(prompt){ process.stdout.write(prompt); muted=true; try { return await rl.question(''); } finally { muted=false; process.stdout.write('\n'); } }
try {
  if (!process.stdin.isTTY) throw new Error('Run this script interactively in your terminal.');
  const email = (await rl.question('Officer email: ')).trim().toLowerCase();
  if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email)) throw new Error('Enter a valid email without environment-file special characters.');
  const password = await secret('Local officer password (at least 8 characters, hidden): ');
  if (password.length < 8 || password.length > 128) throw new Error('Use 8–128 characters.');
  if (password !== await secret('Confirm password: ')) throw new Error('Passwords do not match.');
  const salt = randomBytes(16).toString('hex');
  const hash = pbkdf2Sync(password,Buffer.from(salt,'hex'),600000,32,'sha256').toString('hex');
  const file = resolve(import.meta.dirname,'../.env.local');
  let old=''; try { old=readFileSync(file,'utf8'); } catch(e){ if(e.code!=='ENOENT') throw e; }
  old=old.split(/\r?\n/).filter(line=>!/^\s*(?:export\s+)?VITE_OFFICER_(EMAIL|SALT|HASH)\s*=/.test(line)).join('\n').trimEnd();
  writeFileSync(file,`${old ? old+'\n' : ''}VITE_OFFICER_EMAIL=${email}\nVITE_OFFICER_SALT=${salt}\nVITE_OFFICER_HASH=${hash}\n`,{mode:0o600});
  console.log('Officer configured in client/.env.local. Restart Vite. Do not commit this file or use this setup for public deployment.');
} catch(e) { console.error(e.message); process.exitCode=1; } finally { rl.close(); }
