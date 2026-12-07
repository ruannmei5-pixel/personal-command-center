export function nextFocus(current, action) {
  if(action==='enter') return true;
  if(action==='exit'||action==='escape') return false;
  if(action==='toggle') return !current;
  return current;
}
