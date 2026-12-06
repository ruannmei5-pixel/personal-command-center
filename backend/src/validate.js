import {z} from 'zod';
const id=z.string().min(1).max(120);
const short=z.string().max(5000);
const base={id};
const schemas={
 tasks:z.object({...base,title:short,done:z.boolean(),priority:z.enum(['Low','Medium','High'])}).passthrough(),
 notes:z.object({...base,title:short,content:z.string().max(100000),updatedAt:z.string()}).passthrough(),
 events:z.object({...base,title:short,date:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),type:short}).passthrough(),
 activity:z.object({...base,domain:z.enum(['tasks','notes','events']),action:z.enum(['created','updated','deleted','completed','reopened']),referenceId:short,title:short,at:z.string()}).passthrough(),
 monitors:z.object({...base,name:short,address:z.string().max(50),history:z.array(z.unknown()).max(60)}).passthrough(),
 configs:z.object({...base,title:short,code:z.string().min(1).max(12000)}).passthrough(),
 topologies:z.object({...base,name:short,nodes:z.array(z.unknown()).max(150),links:z.array(z.unknown()).max(300)}).passthrough(),
 widgets:z.object({id:z.literal('dashboard'),order:z.array(z.string()).max(30)}).passthrough(),
};
export function validateRecordPayload(collection,payload){return Boolean(schemas[collection]?.safeParse(payload).success)}
