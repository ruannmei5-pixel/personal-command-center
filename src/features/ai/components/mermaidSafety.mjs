// Phase 5.4.5 hotfix — validate model-generated Mermaid before rendering.
// Failed syntax MUST NOT be passed to mermaid.render(), which can otherwise
// append a large error diagram outside the chat content in some Mermaid 12 builds.
export const MAX_MERMAID_SOURCE_LENGTH = 12000;

export async function renderSafeMermaidSvg(mermaid, source, id) {
  if (
    typeof source !== 'string' ||
    !source.trim() ||
    source.length > MAX_MERMAID_SOURCE_LENGTH ||
    !mermaid ||
    typeof mermaid.parse !== 'function' ||
    typeof mermaid.render !== 'function'
  ) return null;

  try {
    // Mermaid's official API returns false instead of throwing for invalid input.
    const parsed = await mermaid.parse(source, { suppressErrors: true });
    if (!parsed) return null;

    const result = await mermaid.render(id, source);
    if (!result || typeof result.svg !== 'string' || !result.svg.trim()) return null;

    // Defense in depth: some renderer versions resolve an SVG error diagram.
    if (/class\s*=\s*["'][^"']*\berror-(?:icon|text)\b/i.test(result.svg)) return null;
    return result.svg;
  } catch {
    return null;
  }
}
