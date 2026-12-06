import pg from 'pg';
export function createDb(connectionString){
 const pool=new pg.Pool({connectionString,max:10,connectionTimeoutMillis:5000});
 return {pool,async withUser(userId,work){const c=await pool.connect();try{
  await c.query('BEGIN');await c.query("SELECT set_config('app.user_id',$1,true)",[userId]);
  const result=await work(c);await c.query('COMMIT');return result;
 }catch(e){await c.query('ROLLBACK').catch(()=>{});throw e;}finally{c.release();}}};
}
