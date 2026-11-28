import { config } from 'dotenv';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
export const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const envPath = resolve(root, 'server/.env');
config({ path: envPath });
// Supplemental local configuration; shell and server/.env values keep precedence.
export const supplementalEnvPath = resolve(root, 'server.env');
config({ path: supplementalEnvPath });
export function databaseOptions(){
 return {host:process.env.DB_HOST||'127.0.0.1',port:Number(process.env.DB_PORT||3306),user:process.env.DB_USER||'profile_app',password:process.env.DB_PASSWORD||'',database:process.env.DB_NAME||'employee_profile',connectTimeout:8000};
}
export function explainDatabaseError(error){
 if(error.code==='ER_ACCESS_DENIED_ERROR')return 'MySQL rejected the credentials. Configure DB_USER/DB_PASSWORD or DB_ADMIN_USER/DB_ADMIN_PASSWORD in server/.env, then run npm run db:setup.';
 if(['ECONNREFUSED','ETIMEDOUT'].includes(error.code))return 'MySQL is not reachable. Start the MySQL Windows service and check DB_HOST/DB_PORT in server/.env.';
 return `Database setup failed (${error.code||'unknown error'}). Check credentials and database privileges in server/.env.`;
}
