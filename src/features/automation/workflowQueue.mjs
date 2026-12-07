// CCFS Phase 7.2: pure, fail-closed approval queue over the existing Rule Builder engine.
import { normalizeRule, proposeRule, applyApprovedRule } from './ruleBuilder.mjs';
export const QUEUE_LIMIT = 20;
export function candidates(tasks, rule, today) {
  const valid = normalizeRule(rule);
  return valid?.enabled ? proposeRule(tasks, valid, today).slice(0,QUEUE_LIMIT) : [];
}
export function createReview(tasks, rule, today, selectedIds) {
  const valid = normalizeRule(rule);
  if (!valid?.enabled || !Array.isArray(selectedIds) || !selectedIds.length || selectedIds.length > QUEUE_LIMIT || new Set(selectedIds).size !== selectedIds.length) return null;
  const all = candidates(tasks, valid, today);
  const lookup = new Map(all.map(item => [item.id,item]));
  if (selectedIds.some(id => !lookup.has(id))) return null;
  return { rule:valid, today, ids:[...selectedIds], proposals:selectedIds.map(id => lookup.get(id)) };
}
export function validateReview(tasks, review, currentRule, today) {
  if (!review || !currentRule || today!==review.today || JSON.stringify(normalizeRule(currentRule))!==JSON.stringify(review.rule)) return false;
  const live = new Map(candidates(tasks, currentRule, today).map(item=>[item.id,item]));
  return review.ids.length>0 && review.ids.every(id=>live.has(id) && live.get(id).signature===review.proposals.find(p=>p.id===id)?.signature);
}
export function commitReview(tasks, review, currentRule, today, timestamp, idFactory) {
  if (!validateReview(tasks,review,currentRule,today)) return {ok:false, applied:0, tasks};
  return applyApprovedRule(tasks,currentRule,review.proposals,review.ids,today,timestamp,idFactory);
}
