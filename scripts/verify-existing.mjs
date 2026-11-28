import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
import {root} from './config.mjs';
const env={...process.env,VERIFY_EXISTING_DB:'employee_profile'};
const commands=[['node_modules/vitest/vitest.mjs','run','tests/current-db.test.js','tests/migration.test.js','tests/forms.test.jsx','tests/startup.test.js'],['node_modules/vite/bin/vite.js','build','client','--config','client/vite.config.js'],['node_modules/@playwright/test/cli.js','test']];
for(const [entry,...args]of commands){const result=spawnSync(process.execPath,[resolve(root,entry),...args],{cwd:root,env,stdio:'inherit'});if(result.status!==0)process.exit(result.status||1);}
