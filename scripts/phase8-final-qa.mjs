import {spawnSync} from 'node:child_process';
import {readFileSync,existsSync} from 'node:fs';
const pkg=JSON.parse(readFileSync('package.json','utf8'));
const results=[];
function run(label,args){const r=spawnSync(process.execPath,args,{stdio:'inherit'});results.push({check:label,status:r.status===0?'PASS':'FAIL'});}
for(const script of ['build','lint','test']){
 if(!pkg.scripts?.[script]){results.push({check:script,status:'SKIP (script missing)'});continue;}
 // npm invocation through the system shell on Windows, fixed commands only.
 const r=spawnSync('npm',['run',script],{stdio:'inherit',shell:process.platform==='win32'});results.push({check:script,status:r.status===0?'PASS':'FAIL'});
}
for(const [phase,name] of [['8_4_1','layout'],['8_4_1a','overview'],['8_4_2','profiles'],['8_4_3','focus']]){const p=`checks/phase${phase}/${name}.spec.mjs`;if(existsSync(p))run(p,['--test',p]);else results.push({check:p,status:'SKIP (missing)'});}
console.table(results);if(results.some(x=>x.status!=='PASS'))process.exitCode=1;
