import { NextRequest, NextResponse } from 'next/server';
import { ResumeData } from '@/types/resume';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';

// The standard PDF fonts only support WinAnsi (Latin-1) characters. Map the
// common typographic symbols to ASCII and drop anything else (emoji, arrows in
// unsupported scripts, etc.) so PDF generation never fails on user input.
const UNICODE_FALLBACKS: Record<string, string> = {
  '\u2018': "'",
  '\u2019': "'",
  '\u201A': "'",
  '\u201B': "'",
  '\u201C': '"',
  '\u201D': '"',
  '\u201E': '"',
  '\u2013': '-',
  '\u2014': '-',
  '\u2015': '-',
  '\u2212': '-',
  '\u2010': '-',
  '\u2011': '-',
  '\u2022': '-',
  '\u25E6': '-',
  '\u2023': '-',
  '\u2026': '...',
  '\u2192': '->',
  '\u2190': '<-',
  '\u2191': '^',
  '\u2193': 'v',
  '\u21D2': '=>',
  '\u21D0': '<=',
  '\u2122': '(TM)',
  '\u20AC': 'EUR',
  '\u00A9': '(c)',
  '\u00AE': '(R)',
  '\u2713': '[x]',
  '\u2714': '[x]',
  '\u2605': '*',
  '\u2606': '*',
  '\u00A0': ' ',
};

export async function POST(request: NextRequest) {
  try {
    let resume: ResumeData = await request.json();

    resume = {
      personalInfo: {
        fullName: resume?.personalInfo?.fullName || '',
        email: resume?.personalInfo?.email || '',
        phone: resume?.personalInfo?.phone || '',
        location: resume?.personalInfo?.location || '',
        linkedin: resume?.personalInfo?.linkedin || '',
        github: resume?.personalInfo?.github || '',
        portfolio: resume?.personalInfo?.portfolio || '',
        title: resume?.personalInfo?.title || '',
      },
      summary: resume?.summary || '',
      experience: Array.isArray(resume?.experience) ? resume.experience : [],
      education: Array.isArray(resume?.education) ? resume.education : [],
      skills: Array.isArray(resume?.skills) ? resume.skills : [],
      projects: Array.isArray(resume?.projects) ? resume.projects : [],
      certifications: Array.isArray(resume?.certifications) ? resume.certifications : [],
      languages: Array.isArray(resume?.languages) ? resume.languages : [],
      accentColor: typeof resume?.accentColor === 'string' ? resume.accentColor : '#4f46e5',
    };

    const pdfDoc = await PDFDocument.create();
    let page = pdfDoc.addPage([595.28, 841.89]); // A4 size
    const { width, height } = page.getSize();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    const margin = 50;
    const contentWidth = width - 2 * margin;
    let y = height - margin;
    const lineHeight = 14;
    const sectionGap = 20;
    const itemGap = 10;

    const colors = {
      primary: rgb(0.2, 0.4, 0.8),
      text: rgb(0.1, 0.1, 0.1),
      muted: rgb(0.4, 0.4, 0.4),
      light: rgb(0.9, 0.9, 0.9),
    };

    type DrawTextFont = typeof font;

    function sanitizeText(input: unknown, f: DrawTextFont, size: number): string {
      let out = '';
      for (const ch of String(input ?? '')) {
        if (ch === '\n' || ch === '\r') {
          out += ' ';
          continue;
        }
        if (ch === '\t') {
          out += '    ';
          continue;
        }
        if (ch === '\u0000') continue;

        try {
          f.widthOfTextAtSize(ch, size);
          out += ch;
        } catch {
          out += UNICODE_FALLBACKS[ch] ?? '';
        }
      }
      return out;
    }

    function drawText(text: unknown, x: number, yPos: number, options: {
      font?: DrawTextFont;
      size?: number;
      color?: typeof colors.text;
      maxWidth?: number;
    } = {}) {
      const { font: f = font, size = 10, color = colors.text, maxWidth = contentWidth } = options;
      const safeText = sanitizeText(text, f, size);
      const lines = wrapText(safeText, f, size, maxWidth);
      lines.forEach((line, i) => {
        page.drawText(line, { x, y: yPos - i * lineHeight, font: f, size, color });
      });
      return lines.length * lineHeight;
    }

    function wrapText(text: string, font: DrawTextFont, size: number, maxWidth: number): string[] {
      const words = text.split(' ');
      const lines: string[] = [];
      let currentLine = '';

      for (const word of words) {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        const width = font.widthOfTextAtSize(testLine, size);
        if (width > maxWidth && currentLine) {
          lines.push(currentLine);
          currentLine = word;
        } else {
          currentLine = testLine;
        }
      }
      if (currentLine) lines.push(currentLine);
      return lines.length > 0 ? lines : [''];
    }

    function drawSectionTitle(title: string, x: number, yPos: number) {
      page.drawRectangle({
        x,
        y: yPos - 2,
        width: 4,
        height: 16,
        color: colors.primary,
      });
      return drawText(title, x + 8, yPos + 2, { font: fontBold, size: 12, color: colors.text });
    }

    function checkSpace(needed: number) {
      if (y - needed < margin) {
        page = pdfDoc.addPage([595.28, 841.89]);
        y = height - margin;
      }
    }

    // Personal Info
    const { personalInfo } = resume;
    if (personalInfo.fullName || personalInfo.email || personalInfo.phone || personalInfo.location) {
      checkSpace(80);

      // Name
      if (personalInfo.fullName) {
        y -= drawText(personalInfo.fullName, margin, y, { font: fontBold, size: 24, color: colors.text });
      }

      // Title
      if (personalInfo.title) {
        y -= drawText(personalInfo.title, margin, y, { font: font, size: 14, color: colors.primary });
      }

      y -= 8;

      // Contact info
      const contactParts = [];
      if (personalInfo.email) contactParts.push(`Email: ${personalInfo.email}`);
      if (personalInfo.phone) contactParts.push(`Phone: ${personalInfo.phone}`);
      if (personalInfo.location) contactParts.push(`Location: ${personalInfo.location}`);
      if (personalInfo.linkedin) contactParts.push(`LinkedIn: ${personalInfo.linkedin}`);
      if (personalInfo.github) contactParts.push(`GitHub: ${personalInfo.github}`);
      if (personalInfo.portfolio) contactParts.push(`Portfolio: ${personalInfo.portfolio}`);

      if (contactParts.length > 0) {
        const contactText = contactParts.join('  |  ');
        y -= drawText(contactText, margin, y, { font: font, size: 9, color: colors.muted, maxWidth: contentWidth });
      }

      y -= sectionGap;

      // Divider line
      page.drawLine({
        start: { x: margin, y: y + 4 },
        end: { x: width - margin, y: y + 4 },
        thickness: 1,
        color: colors.light,
      });
      y -= sectionGap;
    }

    // Summary
    if (resume.summary) {
      checkSpace(60);
      y -= drawSectionTitle('PROFESSIONAL SUMMARY', margin, y);
      y -= 6;
      y -= drawText(resume.summary, margin, y, { font: font, size: 10, color: colors.text });
      y -= sectionGap;
    }

    // Experience
    if (resume.experience.length > 0) {
      checkSpace(80);
      y -= drawSectionTitle('WORK EXPERIENCE', margin, y);
      y -= 8;

      for (const exp of resume.experience) {
        checkSpace(60);

        // Position and company
        y -= drawText(exp.position, margin, y, { font: fontBold, size: 11, color: colors.text });
        y -= drawText(exp.company, margin, y, { font: font, size: 10, color: colors.primary });

        // Dates and location
        const dateStr = `${exp.startDate} - ${exp.current ? 'Present' : exp.endDate}`;
        const locStr = exp.location ? ` | ${exp.location}` : '';
        y -= drawText(`${dateStr}${locStr}`, margin, y, { font: font, size: 9, color: colors.muted });

        y -= 4;

        // Description
        for (const desc of exp.description || []) {
          checkSpace(30);
          y -= drawText(`• ${desc}`, margin + 10, y, { font: font, size: 9, color: colors.text, maxWidth: contentWidth - 10 });
        }

        y -= itemGap;
      }
      y -= sectionGap;
    }

    // Education
    if (resume.education.length > 0) {
      checkSpace(60);
      y -= drawSectionTitle('EDUCATION', margin, y);
      y -= 8;

      for (const edu of resume.education) {
        checkSpace(50);

        y -= drawText(edu.degree, margin, y, { font: fontBold, size: 11, color: colors.text });
        y -= drawText(edu.institution, margin, y, { font: font, size: 10, color: colors.primary });

        const details = [];
        if (edu.field) details.push(edu.field);
        if (edu.location) details.push(edu.location);
        if (edu.gpa) details.push(`GPA: ${edu.gpa}`);
        if (details.length > 0) {
          y -= drawText(details.join(' | '), margin, y, { font: font, size: 9, color: colors.muted });
        }

        const dateStr = `${edu.startDate} - ${edu.endDate}`;
        y -= drawText(dateStr, margin, y, { font: font, size: 9, color: colors.muted });

        for (const desc of edu.description || []) {
          checkSpace(25);
          y -= drawText(`• ${desc}`, margin + 10, y, { font: font, size: 9, color: colors.text, maxWidth: contentWidth - 10 });
        }

        y -= itemGap;
      }
      y -= sectionGap;
    }

    // Skills
    if (resume.skills.length > 0) {
      checkSpace(50);
      y -= drawSectionTitle('SKILLS', margin, y);
      y -= 8;

      const categorized = resume.skills.reduce((acc, skill) => {
        const cat = skill.category || 'technical';
        if (!acc[cat]) acc[cat] = [];
        acc[cat].push(skill);
        return acc;
      }, {} as Record<string, typeof resume.skills>);

      for (const [category, skills] of Object.entries(categorized)) {
        checkSpace(30);
        const catName = category.charAt(0).toUpperCase() + category.slice(1);
        y -= drawText(`${catName}:`, margin, y, { font: fontBold, size: 10, color: colors.text });

        const skillText = skills.map(s => s.name).join(', ');
        y -= drawText(skillText, margin, y, { font: font, size: 9, color: colors.text, maxWidth: contentWidth });
        y -= 6;
      }
      y -= sectionGap;
    }

    // Projects
    if (resume.projects.length > 0) {
      checkSpace(60);
      y -= drawSectionTitle('PROJECTS', margin, y);
      y -= 8;

      for (const proj of resume.projects) {
        checkSpace(50);

        y -= drawText(proj.name, margin, y, { font: fontBold, size: 11, color: colors.text });

        if (proj.description) {
          y -= drawText(proj.description, margin, y, { font: font, size: 9, color: colors.text, maxWidth: contentWidth });
        }

        if ((proj.technologies || []).length > 0) {
          y -= drawText(`Technologies: ${(proj.technologies || []).join(', ')}`, margin, y, { font: font, size: 9, color: colors.muted, maxWidth: contentWidth });
        }

        const links = [];
        if (proj.link) links.push(`Live: ${proj.link}`);
        if (proj.github) links.push(`GitHub: ${proj.github}`);
        if (links.length > 0) {
          y -= drawText(links.join(' | '), margin, y, { font: font, size: 9, color: colors.primary, maxWidth: contentWidth });
        }

        if (proj.startDate || proj.endDate) {
          y -= drawText(`${proj.startDate} - ${proj.endDate}`, margin, y, { font: font, size: 9, color: colors.muted });
        }

        y -= itemGap;
      }
      y -= sectionGap;
    }

    // Certifications
    if (resume.certifications.length > 0) {
      checkSpace(50);
      y -= drawSectionTitle('CERTIFICATIONS', margin, y);
      y -= 8;

      for (const cert of resume.certifications) {
        checkSpace(40);

        y -= drawText(cert.name, margin, y, { font: fontBold, size: 11, color: colors.text });
        y -= drawText(cert.issuer, margin, y, { font: font, size: 10, color: colors.primary });

        const certDetails = [];
        if (cert.date) certDetails.push(`Issued: ${cert.date}`);
        if (cert.expiryDate) certDetails.push(`Expires: ${cert.expiryDate}`);
        if (cert.credentialId) certDetails.push(`ID: ${cert.credentialId}`);
        if (certDetails.length > 0) {
          y -= drawText(certDetails.join(' | '), margin, y, { font: font, size: 9, color: colors.muted });
        }

        y -= itemGap;
      }
      y -= sectionGap;
    }

    // Languages
    if (resume.languages.length > 0) {
      checkSpace(40);
      y -= drawSectionTitle('LANGUAGES', margin, y);
      y -= 8;

      const langText = resume.languages.map(l => `${l.name} (${l.proficiency})`).join(', ');
      y -= drawText(langText, margin, y, { font: font, size: 10, color: colors.text, maxWidth: contentWidth });
    }

    const pdfBytes = await pdfDoc.save();

    const safeName =
      (personalInfo.fullName || 'resume')
        .normalize('NFKD')
        .replace(/[^\x20-\x7E]/g, '')
        .trim()
        .replace(/\s+/g, '_')
        .replace(/[^A-Za-z0-9_-]/g, '') || 'resume';

    return new NextResponse(Buffer.from(pdfBytes), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${safeName}_resume.pdf"`,
      },
    });
  } catch (error) {
    console.error('PDF generation error:', error);
    return NextResponse.json(
      { error: 'Failed to generate PDF' },
      { status: 500 }
    );
  }
}