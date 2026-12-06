// Regex uses the browser JS engine: no sandbox/timeout available. Reject obvious high-risk patterns.
const MAX_REGEX = 150, MAX_INPUT = 3000;
export function validateRegex(pattern, flags='g') {
  if (typeof pattern !== 'string' || pattern.length > MAX_REGEX) throw new Error(`Pola regex maksimal ${MAX_REGEX} karakter.`);
  if (!/^[dgimsuvy]*$/.test(flags) || new Set(flags).size !== flags.length || (flags.includes('u') && flags.includes('v'))) throw new Error('Flags regex tidak valid atau berulang.');
  // Conservative guard: avoids common nested/repeated ambiguous quantifiers, but not a formal safety proof.
  if (/\([^)]*(?:\+|\*|\{\d+,?\d*\})[^)]*\)\s*(?:\+|\*|\{|\?)/.test(pattern) || /\([^)]*\|[^)]*\)\s*(?:\+|\*|\{)/.test(pattern) || /\.[*+].*\.[*+]/.test(pattern)) {
    throw new Error('Pola berisiko menyebabkan regex lambat (backtracking). Sederhanakan pola.');
  }
  return new RegExp(pattern, flags);
}
export function regexMatches(pattern, flags, input) {
  if (typeof input !== 'string' || input.length > MAX_INPUT) throw new Error(`Teks maksimal ${MAX_INPUT} karakter.`);
  const regexp = validateRegex(pattern, flags);
  const matches = [];
  if (!regexp.global && !regexp.sticky) {
    const one = regexp.exec(input); if (one) matches.push({ text: one[0], index: one.index, groups: one.slice(1) });
  } else {
    let match, scans = 0;
    while ((match = regexp.exec(input)) !== null && matches.length < 100 && ++scans < 110) {
      matches.push({ text: match[0], index: match.index, groups: match.slice(1) });
      if (!match[0]) regexp.lastIndex += 1;
    }
  }
  return matches;
}
