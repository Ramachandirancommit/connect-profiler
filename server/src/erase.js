export async function eraseRequestedEmployee(db,userId,actorId){
 const c=await db.getConnection();
 try{
  await c.beginTransaction();
  const [rows]=await c.query("SELECT u.email,e.profile_id FROM deletion_requests d JOIN users u ON u.id=d.user_id JOIN employee_accounts e ON e.user_id=u.id WHERE d.user_id=? AND d.status='pending' AND u.role IN ('employee','recruiter') FOR UPDATE",[userId]);
  if(!rows[0]){await c.rollback();return false;}
  await c.query('DELETE i FROM interviews i JOIN pipeline p ON p.id=i.pipeline_id WHERE p.candidate_id=?',[userId]);
  await c.query('DELETE o FROM offers o JOIN pipeline p ON p.id=o.pipeline_id WHERE p.candidate_id=?',[userId]);
  await c.query('DELETE FROM pipeline WHERE candidate_id=?',[userId]);
  for(const table of ['interviews','offers','pipeline','jobs'])await c.query(`DELETE FROM ${table} WHERE organization_id IN (SELECT id FROM organizations WHERE user_id=?)`,[userId]);
  await c.query('DELETE FROM organizations WHERE user_id=?',[userId]);
  for(const table of ['notifications','sessions','auth_tokens','deletion_requests','employee_accounts'])await c.query(`DELETE FROM ${table} WHERE user_id=?`,[userId]);
  await c.query('DELETE FROM mail_outbox WHERE recipient=?',[rows[0].email]);
  await c.query('DELETE FROM profile_sections WHERE profile_id=?',[rows[0].profile_id]);
  await c.query('DELETE FROM profiles WHERE id=?',[rows[0].profile_id]);
  await c.query('UPDATE audit_logs SET user_id=NULL WHERE user_id=?',[userId]);
  await c.query('DELETE FROM users WHERE id=?',[userId]);
  await c.query("INSERT INTO audit_logs(user_id,action,entity_id) VALUES(?,'employee_erased',?)",[actorId,String(userId)]);
  await c.commit();return true;
 }catch(e){await c.rollback();throw e;}finally{c.release();}
}
