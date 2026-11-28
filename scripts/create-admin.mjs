import mysql from 'mysql2/promise';
import { randomBytes } from 'node:crypto';
import { databaseOptions } from './config.mjs';
import { hashPassword } from '../server/src/security.js';
import { password } from '../server/src/validation.js';
let input='';for await(const chunk of process.stdin)input+=chunk;
const data=JSON.parse(input);password.parse(data.password);
if(!data.email || !data.name)throw new Error('Provide email, name and password as JSON on stdin.');
const secret=randomBytes(20);const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let bits=0,value=0,base32='';for(const byte of secret){value=(value<<8)|byte;bits+=8;while(bits>=5){base32+=alphabet[(value>>>(bits-5))&31];bits-=5;}}
const db=await mysql.createConnection(databaseOptions());
try{await db.query("INSERT INTO users(email,full_name,password_hash,role,email_verified,mfa_secret) VALUES(?,?,?,'admin',TRUE,?)",[data.email.toLowerCase(),data.name,await hashPassword(data.password),secret.toString('hex')]);console.log('Administrator created. Store this TOTP setup secret in your authenticator now (shown once): '+base32);}finally{await db.end();}
