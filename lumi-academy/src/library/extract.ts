export type DocKind = 'pdf' | 'docx' | 'txt' | 'md' | 'image' | 'link' | 'note';

export function kindOf(f: File): DocKind | null {
  const n = f.name.toLowerCase();
  if (n.endsWith('.pdf') || f.type === 'application/pdf') return 'pdf';
  if (n.endsWith('.docx')) return 'docx';
  if (n.endsWith('.md') || n.endsWith('.markdown')) return 'md';
  if (n.endsWith('.txt') || f.type === 'text/plain') return 'txt';
  if (f.type.startsWith('image/')) return 'image';
  return null;
}

export async function extractText(f: File, kind: DocKind, onProgress?: (p: number) => void): Promise<string> {
  if (kind === 'txt' || kind === 'md') return (await f.text()).slice(0, 2_000_000);
  if (kind === 'docx') {
    const m: any = await import('mammoth');
    const r = await (m.default || m).extractRawText({ arrayBuffer: await f.arrayBuffer() });
    return String(r.value || '').slice(0, 2_000_000);
  }
  if (kind === 'pdf') {
    const pdfjs: any = await import('pdfjs-dist');
    const worker: any = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
    const doc = await pdfjs.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise;
    let out = '';
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i); const tc = await page.getTextContent();
      out += `\n\n[Page ${i}]\n` + tc.items.map((it: any) => it.str).join(' ');
      onProgress?.(i / doc.numPages);
      if (out.length > 2_000_000) break;
    }
    return out.trim();
  }
  return '';
}
