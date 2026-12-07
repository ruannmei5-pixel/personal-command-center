/** Browser QA — optional: install Playwright in a temporary test environment, never production.
 * Usage: node checks/phase6_5/responsive.mjs http://localhost:5173
 * Requires importable playwright package and Chromium installed by operator.
 */
import {writeFileSync,mkdirSync} from 'node:fs';
const url=process.argv[2]||'http://localhost:5173';
if(!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/?/.test(url)){
 console.error('Only localhost URLs accepted.');process.exit(2);
}
let chromium;
try{({chromium}=await import('playwright'));}catch{
 console.error('NOT RUN: Playwright is not installed. Install it in your test environment and retry.');process.exit(2);
}
const browser=await chromium.launch({headless:true});
const widths=[360,400,768,900,1024,1440];
const routes=['overview','tasks','notes','calendar','analytics','network-toolkit','network-topology','developer-tools','network-monitor','ai-assistant','settings'];
const findings=[];
try{
 for(const width of widths){
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
  for(const route of routes){
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   try{
    await page.goto(url.replace(/#.*$/,'')+'#/'.concat(route),{waitUntil:'domcontentloaded',timeout:12000});
    await page.waitForTimeout(350);
    const state=await page.evaluate(()=>({
      viewport:document.documentElement.clientWidth,
      documentWidth:document.documentElement.scrollWidth,
      overflow:[...document.querySelectorAll('body *')].filter(e=>{
        const r=e.getBoundingClientRect(),s=getComputedStyle(e);
        return r.width>0&&r.right>innerWidth+4&&s.position!=='fixed'&&s.visibility!=='hidden'&&s.display!=='none'
      }).slice(0,6).map(e=>({tag:e.tagName,className:String(e.className).slice(0,100)}))
    }));
    if(state.documentWidth>state.viewport+3||errors.length) findings.push({route,width,...state,errors});
   }catch(e){findings.push({route,width,error:String(e)});}
  }
  await page.close();
 }
}finally{await browser.close();}
mkdirSync('.ccfs-backups/phase6-5-reports',{recursive:true});
writeFileSync('.ccfs-backups/phase6-5-reports/browser.json',JSON.stringify({url,widths,routes,findings,generatedAt:new Date().toISOString()},null,2));
console.log(`Responsive QA: ${findings.length} findings; report .ccfs-backups/phase6-5-reports/browser.json`);
if(findings.length)process.exitCode=1;
