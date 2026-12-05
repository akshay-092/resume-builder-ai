import type { ResumeData } from '@/types/resume';

// The resume element that is currently rendered on screen. When available we
// capture it directly so the PDF matches the UI exactly, instead of relying on
// the separate server-side layout.
let pdfElement: HTMLElement | null = null;

export function registerPdfPrintElement(element: HTMLElement): () => void {
  pdfElement = element;
  return () => {
    if (pdfElement === element) {
      pdfElement = null;
    }
  };
}

function safeFileName(fullName: string): string {
  const base =
    fullName
      .normalize('NFKD')
      .replace(/[^\x20-\x7E]/g, '')
      .trim()
      .replace(/\s+/g, '_')
      .replace(/[^A-Za-z0-9_-]/g, '') || 'resume';
  return `${base}_resume.pdf`;
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(url);
  document.body.removeChild(a);
}

interface PdfLink {
  url: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

function normalizeHref(raw: string | null): string | null {
  if (!raw) return null;
  const value = raw.trim();
  if (!value) return null;
  if (/^(https?:|mailto:|tel:)/i.test(value)) return value;
  if (value.startsWith('//')) return `https:${value}`;
  if (/^(#|javascript:)/i.test(value)) return null;
  return `https://${value.replace(/^\/+/, '')}`;
}

// Collect anchors as fractions of the captured element so they can be mapped
// onto the generated PDF pages as clickable link annotations.
function collectLinks(root: HTMLElement): PdfLink[] {
  const rootRect = root.getBoundingClientRect();
  if (!rootRect.width || !rootRect.height) return [];

  const links: PdfLink[] = [];
  root.querySelectorAll('a[href]').forEach((anchor) => {
    const url = normalizeHref(anchor.getAttribute('href'));
    if (!url) return;

    const rect = anchor.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    links.push({
      url,
      x: (rect.left - rootRect.left) / rootRect.width,
      y: (rect.top - rootRect.top) / rootRect.height,
      w: rect.width / rootRect.width,
      h: rect.height / rootRect.height,
    });
  });

  return links;
}

function addLinkAnnotations(
  pdf: { setPage: (page: number) => void; link: (x: number, y: number, w: number, h: number, options: { url: string }) => void; getNumberOfPages: () => number },
  links: PdfLink[],
  pageWidth: number,
  pageHeight: number,
  imageHeight: number
) {
  if (!links.length) return;

  const totalPages = pdf.getNumberOfPages();

  links.forEach((link) => {
    const x = Math.min(Math.max(0, link.x * pageWidth), pageWidth);
    const width = Math.min(link.w * pageWidth, pageWidth - x);
    const top = link.y * imageHeight;
    const pageIndex = Math.min(Math.max(0, Math.floor(top / pageHeight)), totalPages - 1);
    const y = top - pageIndex * pageHeight;
    const height = Math.min(link.h * imageHeight, pageHeight - y);

    if (width <= 0 || height <= 0) return;

    pdf.setPage(pageIndex + 1);
    pdf.link(x, y, width, height, { url: link.url });
  });
}

async function captureElementToPDF(element: HTMLElement, filename: string) {
  // Render through the browser's own layout engine via an SVG foreignObject.
  // Unlike html2canvas (which has no flexbox implementation), this preserves
  // flex rows, gap, icon spacing and alignment exactly like the preview.
  const [{ toCanvas }, { jsPDF }] = await Promise.all([
    import('html-to-image'),
    import('jspdf'),
  ]);

  const previousTransform = element.style.transform;
  const previousBoxShadow = element.style.boxShadow;
  const previousBorderRadius = element.style.borderRadius;

  element.style.transform = 'none';
  element.style.boxShadow = 'none';
  element.style.borderRadius = '0';

  try {
    // Measure anchors while the page is flattened so annotations line up with
    // their rendered positions in the captured image.
    const links = collectLinks(element);

    const canvas = await toCanvas(element, {
      backgroundColor: '#ffffff',
      pixelRatio: 2,
      cacheBust: true,
    });

    const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    const imgData = canvas.toDataURL('image/jpeg', 0.95);
    const imgWidth = pageWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    let heightLeft = imgHeight;
    let position = 0;

    pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;

    while (heightLeft > 0) {
      position -= pageHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
    }

    addLinkAnnotations(pdf, links, pageWidth, pageHeight, imgHeight);

    pdf.save(filename);
  } finally {
    element.style.transform = previousTransform;
    element.style.boxShadow = previousBoxShadow;
    element.style.borderRadius = previousBorderRadius;
  }
}

async function downloadFromServer(resume: ResumeData, filename: string) {
  const response = await fetch('/api/pdf/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(resume),
  });

  if (!response.ok) {
    let message = `Failed to generate PDF (${response.status})`;
    try {
      const data = await response.json();
      if (data?.error) message = data.error;
    } catch {
      // Ignore non-JSON error bodies.
    }
    throw new Error(message);
  }

  triggerBlobDownload(await response.blob(), filename);
}

export async function downloadResumePDF(resume: ResumeData): Promise<void> {
  const filename = safeFileName(resume.personalInfo.fullName || 'resume');

  if (pdfElement) {
    try {
      await captureElementToPDF(pdfElement, filename);
      return;
    } catch (error) {
      console.error('Client-side PDF capture failed, falling back to server:', error);
    }
  }

  await downloadFromServer(resume, filename);
}
