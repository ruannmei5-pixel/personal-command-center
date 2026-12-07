export const PROFILES=['personal','study','engineering','coding'];
const orders={study:['welcome','tasks','agenda','stats','quick'],engineering:['welcome','quick','stats','tasks','agenda'],coding:['welcome','quick','tasks','stats','agenda']};
export function initialLayout(profile,base){return {...base,order:orders[profile]||base.order};}
export function readProfile(raw){return PROFILES.includes(raw)?raw:'personal';}
export function readLayouts(raw){try{const x=JSON.parse(raw);return Object.fromEntries(PROFILES.slice(1).filter(k=>x?.[k]&&typeof x[k]==='object'&&!Array.isArray(x[k])).map(k=>[k,x[k]]));}catch{return {};}}
