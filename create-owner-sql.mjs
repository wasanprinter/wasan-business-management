import { pbkdf2Sync, randomBytes, randomUUID } from 'node:crypto';
import { createInterface } from 'node:readline';
const rl=createInterface({input:process.stdin,output:process.stderr});
const ask=q=>new Promise(resolve=>rl.question(q,resolve));
const quote=s=>"'"+s.replaceAll("'","''")+"'";
try{
 const username=(await ask('Owner username (4-40 chars): ')).trim();
 const display=(await ask('Display name: ')).trim();
 const password=await ask('Password (14+ chars; terminal input is visible): ');
 if(!/^[a-zA-Z0-9._-]{4,40}$/.test(username)) throw Error('Invalid username.');
 if(!display||display.length>100) throw Error('Display name required.');
 if(password.length<14||password.length>200) throw Error('Password must be 14-200 chars.');
 const iterations=310000,salt=randomBytes(16);
 const derived=pbkdf2Sync(password,salt,iterations,32,'sha256');
 const hash=`pbkdf2-sha256$${iterations}$${salt.toString('base64url')}$${derived.toString('base64url')}`;
 console.log(`INSERT INTO users(id,username,password_hash,display_name,is_active) VALUES(${quote(randomUUID())},${quote(username)},${quote(hash)},${quote(display)},1);`);
 console.error('\\nRun against LOCAL D1 first. Never commit this SQL or share your password.');
}finally{rl.close()}
