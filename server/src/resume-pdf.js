import {chromium} from 'playwright';
import {existsSync} from 'node:fs';
let active=0;
export async function sendResumePdf(req,res,data){
 if(active>=2)return res.status(429).json({error:'Resume generation is busy. Try again shortly.'});
 active++;let browser;
 try{
  const candidates=[process.env.PDF_CHROMIUM_PATH,process.env.LOCALAPPDATA+'/ms-playwright/chromium-1208/chrome-win64/chrome.exe',process.env.PROGRAMFILES+'/Google/Chrome/Application/chrome.exe',process.env['PROGRAMFILES(X86)']+'/Microsoft/Edge/Application/msedge.exe'].filter(Boolean);
  const executablePath=candidates.find(path=>existsSync(path));
  browser=await chromium.launch({headless:true,...(executablePath?{executablePath}:{})});
  const page=await browser.newPage({viewport:{width:1122,height:794},serviceWorkers:'block'});
  const origin=`http://127.0.0.1:${req.socket.localPort}`;
  await page.route('**/*',async route=>{
   const url=new URL(route.request().url());
   if(url.origin!==origin)return route.abort();
   if(url.pathname==='/api/resume-render-data')return route.fulfill({json:data});
   if(url.pathname==='/api/auth/me')return route.fulfill({json:{user:null}});
   if(url.pathname.startsWith('/api/'))return route.abort();
   return route.continue();
  });
  await page.goto(origin+'/resume-document',{waitUntil:'networkidle',timeout:60000});
  await page.locator('[data-resume-ready="true"]').waitFor({timeout:30000});
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(image=>image.complete?Promise.resolve():new Promise(resolve=>{image.onload=resolve;image.onerror=resolve;})));});
  await page.emulateMedia({media:'screen'});
  const pdf=await page.pdf({format:'A4',landscape:true,printBackground:true,margin:{top:'8mm',bottom:'8mm',left:'8mm',right:'8mm'},timeout:60000});
  const name=String(data.summary.displayName||'Professional').replace(/[^a-z0-9 -]/gi,'').trim().replace(/\s+/g,'-')||'Professional';
  res.set({'Content-Type':'application/pdf','Content-Disposition':`attachment; filename="${name}-Resume.pdf"`,'Cache-Control':'no-store'}).send(pdf);
 }finally{if(browser)await browser.close();active--;}
}
