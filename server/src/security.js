import { randomBytes, scrypt as scryptCallback, timingSafeEqual, createHash, createHmac } from 'node:crypto';
import { promisify } from 'node:util';
const scrypt=promisify(scryptCallback);
export const token=()=>randomBytes(32).toString('hex');
export const digest=value=>createHash('sha256').update(value).digest('hex');
export async function hashPassword(password){const salt=randomBytes(16).toString('hex');return `${salt}:${(await scrypt(password,salt,64)).toString('hex')}`;}
export async function verifyPassword(password,stored){const [salt,key]=stored.split(':');const derived=await scrypt(password,salt,64);const expected=Buffer.from(key,'hex');return expected.length===derived.length&&timingSafeEqual(expected,derived);}
export function verifyTotp(secret,code,now=Date.now()){
 if(!secret || !/^\d{6}$/.test(code||''))return false;
 for(let window=-1;window<=1;window++){
  const counter=Buffer.alloc(8);counter.writeBigUInt64BE(BigInt(Math.floor(now/30000)+window));
  const mac=createHmac('sha1',Buffer.from(secret,'hex')).update(counter).digest();const offset=mac[19]&15;
  if(String((mac.readUInt32BE(offset)&0x7fffffff)%1000000).padStart(6,'0')===code)return true;
 }
 return false;
}
