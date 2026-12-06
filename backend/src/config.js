export const COLLECTIONS = Object.freeze(['monitors','configs','topologies','widgets','tasks','notes','events','activity']);
export function requiredConfig(env=process.env) {
  for(const k of ['DATABASE_URL','CCFS_PASSWORD_PEPPER','CCFS_ALLOWED_ORIGIN']) if(!env[k]) throw new Error(`Missing environment variable ${k}`);
  if(env.CCFS_PASSWORD_PEPPER.length<32)throw new Error('CCFS_PASSWORD_PEPPER must be >=32 chars');
  if(env.NODE_ENV==='production'&&env.COOKIE_SECURE!=='1')throw new Error('HTTPS secure cookies required in production');
  return {db:env.DATABASE_URL,pepper:env.CCFS_PASSWORD_PEPPER,origin:env.CCFS_ALLOWED_ORIGIN,host:env.CCFS_LISTEN_HOST||'127.0.0.1',port:Number(env.CCFS_PORT||4320),secure:env.COOKIE_SECURE==='1'};
}
