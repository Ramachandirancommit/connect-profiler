import nodemailer from 'nodemailer';
// Development capture is held only in process memory and never exposed via HTTP.
export const developmentMail=[];
export async function sendMail(to,subject,text){
 if(!process.env.SMTP_HOST){
  if(process.env.NODE_ENV==='production')throw new Error('SMTP must be configured in production.');
  developmentMail.push({to,subject,text});if(developmentMail.length>100)developmentMail.shift();
  console.log(`[DEV MAIL] ${to} | ${subject}\n${text}`);return;
 }
 const transport=nodemailer.createTransport({host:process.env.SMTP_HOST,port:Number(process.env.SMTP_PORT||587),secure:process.env.SMTP_SECURE==='true',requireTLS:process.env.SMTP_SECURE!=='true',...(process.env.SMTP_TLS_SERVERNAME?{tls:{servername:process.env.SMTP_TLS_SERVERNAME}}:{}),connectionTimeout:10000,socketTimeout:20000,auth:{user:process.env.SMTP_USER,pass:process.env.SMTP_PASSWORD}});
 await transport.sendMail({from:process.env.MAIL_FROM,to,subject,text});
}
export function startMailWorker(db){
 let running=false,stopped=false;
 const tick=async()=>{
  if(running||stopped)return;running=true;let row;
  try{
   const c=await db.getConnection();
   try{await c.beginTransaction();const [rows]=await c.query('SELECT * FROM mail_outbox WHERE attempts<8 AND next_attempt_at<=UTC_TIMESTAMP() AND (locked_at IS NULL OR locked_at<DATE_SUB(UTC_TIMESTAMP(),INTERVAL 10 MINUTE)) ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED');row=rows[0];if(row)await c.query('UPDATE mail_outbox SET locked_at=UTC_TIMESTAMP(),attempts=attempts+1 WHERE id=?',[row.id]);await c.commit();}catch(e){await c.rollback();throw e;}finally{c.release();}
   if(row){try{await sendMail(row.recipient,row.subject,row.body);await db.query('DELETE FROM mail_outbox WHERE id=?',[row.id]);}catch(e){console.error('Queued email delivery failed; retry scheduled.');await db.query('UPDATE mail_outbox SET locked_at=NULL,next_attempt_at=DATE_ADD(UTC_TIMESTAMP(),INTERVAL 5 MINUTE) WHERE id=?',[row.id]);}}
   await db.query('DELETE FROM sessions WHERE expires_at<UTC_TIMESTAMP()');await db.query('DELETE FROM auth_tokens WHERE expires_at<UTC_TIMESTAMP()');
  }catch(e){console.error('Email worker failed:',e.code||'delivery error');}finally{running=false;}
 };
 const timer=setInterval(tick,10000);timer.unref();void tick();
 return ()=>{stopped=true;clearInterval(timer);};
}
