import {readdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
for(const folder of ['server/src','scripts'])for(const file of readdirSync(folder)){if(!/\.(mjs|js)$/.test(file))continue;const result=spawnSync(process.execPath,['--check',`${folder}/${file}`],{stdio:'inherit'});if(result.status!==0)process.exit(result.status||1);}
console.log('All server and operational scripts pass syntax checks.');
