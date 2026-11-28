import {createHmac,timingSafeEqual,randomBytes} from 'node:crypto';
import express from 'express';
import {z} from 'zod';
export const PLANS=[
 {key:'low',name:'Low',candidateLimit:100,scope:'Candidate access',prices:{INR:700000,USD:70000}},
 {key:'medium',name:'Medium',candidateLimit:1000,scope:'Candidate access',prices:{INR:2500000}},
 {key:'india',name:'India access',candidateLimit:null,scope:'India',prices:{INR:4500000}},
 {key:'worldwide',name:'Worldwide access',candidateLimit:null,scope:'Worldwide',prices:{INR:7500000,USD:750000}},
];
export function validSignature(body,signature,secret){
 if(!secret||typeof signature!=='string'||!/^[a-f0-9]{64}$/i.test(signature))return false;
 return timingSafeEqual(Buffer.from(createHmac('sha256',secret).update(body).digest('hex'),'hex'),Buffer.from(signature,'hex'));
}
export function annualEnd(date){const result=new Date(date);const month=result.getUTCMonth();result.setUTCFullYear(result.getUTCFullYear()+1);if(result.getUTCMonth()!==month)result.setUTCDate(0);return result;}
const route=fn=>(req,res,next)=>Promise.resolve(fn(req,res)).catch(next);
const ready=()=>Boolean(process.env.RAZORPAY_KEY_ID&&process.env.RAZORPAY_KEY_SECRET&&process.env.RAZORPAY_CHECKOUT_ENABLED==='true');
const renewalsReady=()=>ready()&&process.env.RAZORPAY_RENEWALS_ENABLED==='true';
async function gateway(path,method='GET',body){
 const response=await fetch('https://api.razorpay.com/v1/'+path,{method,headers:{Authorization:'Basic '+Buffer.from(process.env.RAZORPAY_KEY_ID+':'+process.env.RAZORPAY_KEY_SECRET).toString('base64'),'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw new Error('Payment provider request failed. Please try again later.');
 return response.json();
}
async function activate(db,orderId,paymentId){
 const payment=await gateway('payments/'+encodeURIComponent(paymentId));
 const c=await db.getConnection();
 try{
  await c.beginTransaction();
  const [rows]=await c.query('SELECT * FROM billing_orders WHERE order_id=? FOR UPDATE',[orderId]);const order=rows[0];
  if(!order||payment.order_id!==orderId||payment.status!=='captured'||payment.currency!==order.currency||payment.amount!==order.amount)throw new Error('Payment has not been captured for this order. Access was not changed.');
  if(order.status!=='paid'){
   const [accounts]=await c.query('SELECT * FROM business_billing WHERE organization_id=? FOR UPDATE',[order.organization_id]);
   const start=new Date(Math.max(Date.now(),new Date(accounts[0].trial_ends_at).getTime(),accounts[0].paid_until?new Date(accounts[0].paid_until).getTime():0));
   await c.query('UPDATE business_billing SET plan_key=?,paid_until=? WHERE organization_id=?',[order.plan_key,annualEnd(start),order.organization_id]);
   await c.query("UPDATE billing_orders SET status='paid',payment_id=? WHERE order_id=?",[paymentId,orderId]);
  }
  await c.commit();
 }catch(e){await c.rollback();throw e;}finally{c.release();}
}
async function syncRenewal(db,subscriptionId,paymentId){
 const [rows]=await db.query('SELECT * FROM business_renewals WHERE subscription_id=?',[subscriptionId]);const renewal=rows[0];
 if(!renewal)return;
 const subscription=await gateway('subscriptions/'+encodeURIComponent(subscriptionId));
 if(subscription.plan_id!==renewal.gateway_plan_id)throw new Error('Subscription plan mismatch.');
 await db.query('UPDATE business_renewals SET status=? WHERE subscription_id=?',[subscription.status,subscriptionId]);
 if(!paymentId||subscription.status!=='active'||!subscription.current_end)return;
 const payment=await gateway('payments/'+encodeURIComponent(paymentId));
 if(payment.status!=='captured'||payment.amount!==renewal.amount||payment.currency!==renewal.currency||!payment.invoice_id)throw new Error('Renewal payment has not been captured.');
 const invoice=await gateway('invoices/'+encodeURIComponent(payment.invoice_id));
 if(invoice.subscription_id!==subscriptionId||invoice.status!=='paid'||invoice.payment_id!==paymentId)throw new Error('Renewal invoice mismatch.');
 const end=new Date(subscription.current_end*1000);
 await db.query('UPDATE business_billing SET plan_key=?,paid_until=GREATEST(COALESCE(paid_until,trial_ends_at),?) WHERE organization_id=?',[renewal.plan_key,end,renewal.organization_id]);
}
export function registerBillingWebhook(app,db){
 app.post('/api/billing/webhook',express.raw({type:'application/json',limit:'128kb'}),route(async(req,res)=>{
  if(!process.env.RAZORPAY_WEBHOOK_SECRET)return res.status(503).json({error:'Payment webhooks are not configured.'});
  if(!Buffer.isBuffer(req.body)||!validSignature(req.body,req.get('x-razorpay-signature'),process.env.RAZORPAY_WEBHOOK_SECRET))return res.status(400).json({error:'Invalid webhook signature.'});
  const event=JSON.parse(req.body.toString());const payment=event.payload?.payment?.entity;
  const subscription=event.payload?.subscription?.entity;
  if(event.event?.startsWith('subscription.')&&subscription?.id)await syncRenewal(db,subscription.id,event.event==='subscription.charged'?payment?.id:undefined);
  else if(['payment.captured','order.paid'].includes(event.event)&&payment?.order_id&&payment?.id){const [orders]=await db.query('SELECT order_id FROM billing_orders WHERE order_id=?',[payment.order_id]);if(orders.length)await activate(db,payment.order_id,payment.id);}
  res.json({received:true});
 }));
}
export function registerBilling(app,db,{requireRole}){
 const owner=async req=>{const [rows]=await db.query('SELECT id FROM organizations WHERE user_id=?',[req.user.id]);return rows[0];};
 const account=async org=>{
  await db.query('INSERT IGNORE INTO business_billing(organization_id,trial_ends_at) VALUES(?,?)',[org.id,annualEnd(new Date())]);
  const [rows]=await db.query('SELECT trial_started_at,trial_ends_at,plan_key,paid_until FROM business_billing WHERE organization_id=?',[org.id]);return rows[0];
 };
 app.get('/api/billing',requireRole('employee','recruiter'),route(async(req,res)=>{
  const org=await owner(req);
  if(!org)return res.json({employeeFree:true,plans:[],checkoutEnabled:false});
  const [renewals]=await db.query('SELECT subscription_id,status,cancel_scheduled FROM business_renewals WHERE organization_id=?',[org.id]);
  res.set('Cache-Control','no-store').json({employeeFree:true,business:await account(org),renewal:renewals[0]||null,plans:PLANS,checkoutEnabled:ready(),renewalsEnabled:renewalsReady(),limitsEnforced:false});
 }));
 app.post('/api/billing/subscriptions',requireRole('recruiter'),route(async(req,res)=>{
  if(!renewalsReady())return res.status(503).json({error:'Annual automatic renewal is not enabled yet. Your free year remains available.'});
  const {planKey,currency}=z.object({planKey:z.enum(['low','medium','india','worldwide']),currency:z.enum(['INR']),consent:z.literal(true)}).strict().parse(req.body);
  const plan=PLANS.find(p=>p.key===planKey),amount=plan.prices[currency];
  const org=await owner(req);if(!org)return res.status(403).json({error:'A business account is required.'});await account(org);
  const c=await db.getConnection();let subscription;
  try{
   await c.beginTransaction();const [accounts]=await c.query('SELECT * FROM business_billing WHERE organization_id=? FOR UPDATE',[org.id]);
   const [existing]=await c.query('SELECT * FROM business_renewals WHERE organization_id=?',[org.id]);
   if(existing[0]&&!['cancelled','completed','expired'].includes(existing[0].status))return await c.rollback(),res.status(409).json({error:'A renewal mandate already exists. Manage it before choosing another plan.'});
   const gatewayPlan=await gateway('plans','POST',{period:'yearly',interval:1,item:{name:'SyncCommit '+plan.name+' annual',amount,currency}});
   const start=Math.floor(Math.max(Date.now()+300000,new Date(accounts[0].trial_ends_at).getTime(),accounts[0].paid_until?new Date(accounts[0].paid_until).getTime():0)/1000);
   subscription=await gateway('subscriptions','POST',{plan_id:gatewayPlan.id,total_count:10,quantity:1,start_at:start,customer_notify:1,notes:{organization_id:String(org.id)}});
   await c.query('INSERT INTO business_renewals(organization_id,subscription_id,gateway_plan_id,plan_key,currency,amount,status,consent_at,cancel_scheduled) VALUES(?,?,?,?,?,?,?,UTC_TIMESTAMP(),FALSE) ON DUPLICATE KEY UPDATE subscription_id=VALUES(subscription_id),gateway_plan_id=VALUES(gateway_plan_id),plan_key=VALUES(plan_key),currency=VALUES(currency),amount=VALUES(amount),status=VALUES(status),consent_at=UTC_TIMESTAMP(),cancel_scheduled=FALSE',[org.id,subscription.id,gatewayPlan.id,planKey,currency,amount,subscription.status]);await c.commit();
  }catch(e){await c.rollback();throw e;}finally{c.release();}
  res.json({subscriptionId:subscription.id,keyId:process.env.RAZORPAY_KEY_ID,name:plan.name});
 }));
 app.post('/api/billing/subscriptions/verify',requireRole('recruiter'),route(async(req,res)=>{
  if(!renewalsReady())return res.status(503).json({error:'Automatic renewals are not enabled.'});
  const data=z.object({razorpay_subscription_id:z.string().regex(/^sub_[a-zA-Z0-9]+$/),razorpay_payment_id:z.string().regex(/^pay_[a-zA-Z0-9]+$/),razorpay_signature:z.string().length(64)}).strict().parse(req.body);
  const org=await owner(req);const [rows]=await db.query('SELECT subscription_id FROM business_renewals WHERE organization_id=? AND subscription_id=?',[org?.id||0,data.razorpay_subscription_id]);
  if(!rows.length||!validSignature(data.razorpay_payment_id+'|'+rows[0].subscription_id,data.razorpay_signature,process.env.RAZORPAY_KEY_SECRET))return res.status(400).json({error:'Renewal mandate verification failed.'});
  await syncRenewal(db,rows[0].subscription_id);res.json({message:'Renewal authorization verified. The first year stays free; annual billing starts on the scheduled date.'});
 }));
 app.post('/api/billing/subscriptions/cancel',requireRole('recruiter'),route(async(req,res)=>{
  if(!renewalsReady())return res.status(503).json({error:'Renewals are not enabled.'});const org=await owner(req);
  const [rows]=await db.query('SELECT * FROM business_renewals WHERE organization_id=?',[org?.id||0]);if(!rows[0])return res.status(404).json({error:'No renewal mandate exists.'});
  const current=await gateway('subscriptions/'+encodeURIComponent(rows[0].subscription_id));
  if(!['cancelled','completed','expired'].includes(current.status)){const subscription=await gateway('subscriptions/'+encodeURIComponent(rows[0].subscription_id)+'/cancel','POST',{cancel_at_cycle_end:current.status==='active'?1:0});await db.query('UPDATE business_renewals SET status=?,cancel_scheduled=TRUE WHERE organization_id=?',[subscription.status,org.id]);}
  res.json({message:'Automatic renewal cancelled. Existing free or paid access is retained.'});
 }));
 app.post('/api/billing/orders',requireRole('recruiter'),route(async(req,res)=>{
  if(!ready())return res.status(503).json({error:'Checkout is not enabled yet. Your free business year remains available.'});
  const {planKey,currency}=z.object({planKey:z.enum(['low','medium','india','worldwide']),currency:z.enum(['INR','USD'])}).strict().parse(req.body);
  const plan=PLANS.find(p=>p.key===planKey),amount=plan.prices[currency];
  if(!amount)return res.status(400).json({error:'This currency is not available for the selected plan.'});
  const org=await owner(req);if(!org)return res.status(403).json({error:'A business account is required.'});await account(org);
  const order=await gateway('orders','POST',{amount,currency,receipt:'sc_'+randomBytes(12).toString('hex'),notes:{organization_id:String(org.id),plan:planKey}});
  await db.query('INSERT INTO billing_orders(order_id,organization_id,plan_key,currency,amount) VALUES(?,?,?,?,?)',[order.id,org.id,planKey,currency,amount]);
  res.json({orderId:order.id,keyId:process.env.RAZORPAY_KEY_ID,amount,currency,name:plan.name});
 }));
 app.post('/api/billing/verify',requireRole('recruiter'),route(async(req,res)=>{
  if(!ready())return res.status(503).json({error:'Checkout is not enabled.'});
  const data=z.object({razorpay_order_id:z.string().regex(/^order_[a-zA-Z0-9]+$/),razorpay_payment_id:z.string().regex(/^pay_[a-zA-Z0-9]+$/),razorpay_signature:z.string().length(64)}).strict().parse(req.body);
  const org=await owner(req);const [orders]=await db.query('SELECT order_id FROM billing_orders WHERE order_id=? AND organization_id=?',[data.razorpay_order_id,org?.id||0]);
  if(!orders.length||!validSignature(data.razorpay_order_id+'|'+data.razorpay_payment_id,data.razorpay_signature,process.env.RAZORPAY_KEY_SECRET))return res.status(400).json({error:'Payment verification failed.'});
  await activate(db,data.razorpay_order_id,data.razorpay_payment_id);res.json({message:'Payment verified. Annual access updated.'});
 }));
}
