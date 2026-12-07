// CCFS_PHASE_7_5_KNOWLEDGE_SEARCH: query helpers, no requests or stored data.
const SUGGESTIONS = [
  {label:'Routing & OSPF', query:'OSPF routing area backbone'},
  {label:'VLAN & Switching', query:'VLAN switch trunk tagging'},
  {label:'Server & DNS', query:'Debian DNS Bind9 server'},
  {label:'AI & Python', query:'Python AI model assistant'},
];
export const KNOWLEDGE_QUERIES = Object.freeze(SUGGESTIONS.map(x=>Object.freeze({...x})));
export function summarizeSources(items) {
  const counts={tasks:0,notes:0,configs:0};
  for(const item of Array.isArray(items)?items:[]) if(Object.prototype.hasOwnProperty.call(counts,item?.collection))counts[item.collection]++;
  return counts;
}
export function safeKnowledgeQuery(input) {
  const value=String(input??'').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim();
  return value.slice(0,300);
}
