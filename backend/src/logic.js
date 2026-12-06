// Pure rules reused by backend tests. Clock order is never an authority for conflict resolution.
export const MAX_BATCH=50;
export const MAX_RECORD_BYTES=128*1024;
export function compareVersions(expected,current){
 if(!Number.isSafeInteger(expected)||expected<0)throw new Error('Invalid base version');
 if(current===expected)return 'apply';
 return 'conflict';
}
export function safeOp(op){
 if(!op||typeof op!=='object'||Array.isArray(op))return false;
 if(!['put','delete'].includes(op.action)||typeof op.collection!=='string'||typeof op.recordId!=='string')return false;
 if(op.recordId.length<1||op.recordId.length>120||!Number.isSafeInteger(op.baseVersion)||op.baseVersion<0)return false;
 if(op.action==='put'&&(!op.payload||typeof op.payload!=='object'||Array.isArray(op.payload)||op.payload.id!==op.recordId))return false;
 if(op.action==='put'&&Buffer.byteLength(JSON.stringify(op.payload))>MAX_RECORD_BYTES)return false;
 return true;
}
export function resolveChoice(choice,local,remote){
 if(choice==='keep_remote')return {action:'noop',payload:remote};
 if(choice==='keep_local')return {action:'put',payload:local};
 if(choice==='delete')return {action:'delete',payload:null};
 throw new Error('Explicit conflict decision required');
}
export function backoffMs(attempt){return Math.min(60000,1000*2**Math.min(attempt,6));}
