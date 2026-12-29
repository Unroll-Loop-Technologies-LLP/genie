// Standalone lightweight PDF invoice text extractor.
// Extracts readable text literals from uncompressed PDF BT...ET blocks (Tj / TJ operators)
// with zero external native/WASM dependencies. Flags scanned/image-only PDFs for OCR fallback.

export type PdfExtractResult = {
  text: string;
  needsOcr: boolean;
  pageHints: number;
};

function unescapePdfString(raw: string): string {
  return raw
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t')
    .replace(/\\\(/g, '(')
    .replace(/\\\)/g, ')')
    .replace(/\\\\/g, '\\')
    .replace(/\\([0-7]{1,3})/g, (_, oct) => String.fromCharCode(parseInt(oct, 8)));
}

export function extractPdfText(binaryText: string): PdfExtractResult {
  if (!binaryText || !binaryText.includes('%PDF')) {
    return { text: '', needsOcr: true, pageHints: 0 };
  }

  const pageHints = (binaryText.match(/\/Type\s*\/Page\b(?!s)/g) ?? []).length;
  const blocks = binaryText.match(/BT[\s\S]*?ET/g) ?? [];
  const chunks: string[] = [];

  for (const block of blocks) {
    // Simple (text) Tj operators
    for (const m of block.matchAll(/\(((?:\\.|[^\\)])*)\)\s*Tj/g)) {
      const s = unescapePdfString(m[1]).trim();
      if (s) chunks.push(s);
    }
    // Array [(a) -10 (b)] TJ operators
    for (const arr of block.matchAll(/\[([\s\S]*?)\]\s*TJ/g)) {
      const parts: string[] = [];
      for (const m of arr[1].matchAll(/\(((?:\\.|[^\\)])*)\)/g)) {
        parts.push(unescapePdfString(m[1]));
      }
      const joined = parts.join('').replace(/\s+/g, ' ').trim();
      if (joined) chunks.push(joined);
    }
  }

  const text = chunks.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  // Scanned or FlateDecode-only PDFs return little/no literal text -> route to OCR/decompressor
  const needsOcr = text.length < 16;
  return { text, needsOcr, pageHints };
}
