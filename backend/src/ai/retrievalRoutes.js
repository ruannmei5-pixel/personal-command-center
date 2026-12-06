// CCFS_PHASE_5_4_3: Configuration Library retrieval enabled with opt-in permissions.
import { z } from 'zod';
import { searchUserRecords } from './retrieval.mjs';
const searchSchema = z.object({query:z.string().trim().min(2).max(300),sources:z.array(z.enum(['tasks','notes','configs'])).min(1).max(3)}).strict();
export function registerAiRetrievalRoutes(app, auth, asyncRoute, db) {
  app.post('/api/sync/ai/context/search',auth,asyncRoute(async(req,res)=>{
    const parsed=searchSchema.safeParse(req.body);
    if(!parsed.success)return res.status(400).json({error:'Tulis query 2-300 karakter dan pilih Tasks, Notes, atau Configs.'});
    try {
      const results=await searchUserRecords(db,req.user.id,parsed.data.query,parsed.data.sources);
      return res.json({results,scope:'account-synced-records',sentToProvider:false});
    } catch(err){if(err.status)return res.status(err.status).json({error:err.message});throw err;}
  }));
}
