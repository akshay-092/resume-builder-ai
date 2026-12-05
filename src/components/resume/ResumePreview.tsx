'use client';

import * as React from 'react';
import { Download, Mail, Phone, Link, Globe, MapPin, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useResumeStore } from '@/lib/store';
import { ResumeData } from '@/types/resume';
import { cn, formatDate, getInitials } from '@/lib/utils';
import { downloadResumePDF, registerPdfPrintElement } from '@/lib/pdf';

const sectionOrder: (keyof ResumeData)[] = [
  'personalInfo',
  'summary',
  'experience',
  'education',
  'skills',
  'projects',
  'certifications',
  'languages',
];

const skillCategories = {
  technical: 'Technical Skills',
  soft: 'Soft Skills',
  language: 'Languages',
  tool: 'Tools',
};

const proficiencyLabels = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
  expert: 'Expert',
};

const languageProficiencyLabels = {
  native: 'Native',
  fluent: 'Fluent',
  professional: 'Professional',
  conversational: 'Conversational',
  basic: 'Basic',
};

const ACCENT_PRESETS = [
  '#4f46e5',
  '#2563eb',
  '#0891b2',
  '#059669',
  '#ca8a04',
  '#ea580c',
  '#e11d48',
  '#7c3aed',
  '#334155',
];

function hexToRgba(hex: string, alpha: number): string {
  const normalized = hex.replace('#', '');
  const full =
    normalized.length === 3
      ? normalized
          .split('')
          .map((char) => char + char)
          .join('')
      : normalized;
  const value = Number.parseInt(full, 16);
  if (!Number.isFinite(value) || full.length !== 6) {
    return `rgba(79, 70, 229, ${alpha})`;
  }
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function toExternalHref(value: string): string {
  if (/^https?:\/\//i.test(value)) return value;
  if (value.startsWith('//')) return `https:${value}`;
  return `https://${value.replace(/^\/+/, '')}`;
}

function renderPersonalInfo(data: ResumeData['personalInfo']) {
  if (!data.fullName && !data.email && !data.phone && !data.location) return null;

  const contacts = [
    { key: 'email', value: data.email, Icon: Mail, href: data.email ? `mailto:${data.email}` : undefined },
    {
      key: 'phone',
      value: data.phone,
      Icon: Phone,
      href: data.phone ? `tel:${data.phone.replace(/[^\d+]/g, '')}` : undefined,
    },
    { key: 'location', value: data.location, Icon: MapPin, href: undefined },
    { key: 'linkedin', value: data.linkedin, Icon: Link, href: data.linkedin ? toExternalHref(data.linkedin) : undefined },
    { key: 'github', value: data.github, Icon: Link, href: data.github ? toExternalHref(data.github) : undefined },
    { key: 'portfolio', value: data.portfolio, Icon: Globe, href: data.portfolio ? toExternalHref(data.portfolio) : undefined },
  ].filter((c) => c.value);

  return (
    <div className="mb-8">
      <div className="flex flex-col lg:flex-row items-start lg:items-center gap-6 mb-6">
        <div className="flex-shrink-0">
          <div
            className="h-20 w-20 rounded-2xl flex items-center justify-center text-3xl font-bold text-white"
            style={{
              backgroundColor: 'var(--primary)',
              backgroundImage:
                'linear-gradient(135deg, rgba(255,255,255,0.28) 0%, rgba(0,0,0,0.18) 100%)',
              boxShadow: '0 10px 24px -6px rgba(15, 23, 42, 0.35)',
            }}
          >
            {getInitials(data.fullName || 'User')}
          </div>
        </div>
        <div className="flex-1">
          <h1 className="text-3xl font-bold text-foreground tracking-tight">{data.fullName || 'Your Name'}</h1>
          {data.title && (
            <p className="text-lg text-primary font-medium mt-1">{data.title}</p>
          )}
          {contacts.length > 0 && (
            <div className="flex flex-wrap gap-4 mt-4 text-sm text-muted-foreground">
              {contacts.map((c) => {
                const Icon = c.Icon;
                const className = 'flex items-center gap-1.5 hover:text-primary transition-colors';
                const content = (
                  <>
                    <Icon className="h-4 w-4" />
                    {c.value}
                  </>
                );
                const isExternal = !!c.href && /^https?:/i.test(c.href);
                return c.href ? (
                  <a
                    key={c.key}
                    href={c.href}
                    target={isExternal ? '_blank' : undefined}
                    rel={isExternal ? 'noopener noreferrer' : undefined}
                    className={className}
                  >
                    {content}
                  </a>
                ) : (
                  <span key={c.key} className={className}>
                    {content}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      </div>
      <div className="h-[1px] bg-border" />
    </div>
  );
}

function renderSummary(summary: string) {
  if (!summary) return null;

  return (
    <div className="mb-8">
      <h2 className="text-sm font-semibold uppercase tracking-widest text-primary mb-3 flex items-center gap-2">
        <span className="h-1 w-6 bg-primary rounded" />
        Professional Summary
      </h2>
      <p className="text-muted-foreground leading-relaxed text-lg">{summary}</p>
      <div className="h-[1px] bg-border mt-6" />
    </div>
  );
}

function renderExperience(experience: ResumeData['experience']) {
  if (!experience.length) return null;

  return (
    <div className="mb-8">
      <h2 className="text-sm font-semibold uppercase tracking-widest text-primary mb-6 flex items-center gap-2">
        <span className="h-1 w-6 bg-primary rounded" />
        Work Experience
      </h2>
      <div className="space-y-6">
        {experience.map((exp) => (
          <div key={exp.id} className="group">
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3 mb-3">
              <div className="flex-1">
                <h3 className="text-lg font-bold text-foreground">{exp.position}</h3>
                <p className="text-primary font-medium">{exp.company}</p>
                {exp.location && (
                  <p className="text-sm text-muted-foreground mt-0.5 flex items-center gap-1">
                    <MapPin className="h-3 w-3" /> {exp.location}
                  </p>
                )}
              </div>
              <div className="text-right text-sm text-muted-foreground whitespace-nowrap">
                <p className="font-medium text-foreground">
                  {formatDate(exp.startDate)} – {exp.current ? 'Present' : formatDate(exp.endDate)}
                </p>
              </div>
            </div>
            {exp.description.length > 0 && (
              <ul className="space-y-2 list-disc list-inside text-sm text-muted-foreground pl-2">
                {exp.description.map((desc, i) => (
                  <li key={i}>{desc}</li>
                ))}
              </ul>
            )}
            {exp.id !== experience[experience.length - 1]?.id && (
              <div className="h-[1px] bg-border mt-4" />
            )}
          </div>
        ))}
      </div>
      <div className="h-[1px] bg-border mt-6" />
    </div>
  );
}

function renderEducation(education: ResumeData['education']) {
  if (!education.length) return null;

  return (
    <div className="mb-8">
      <h2 className="text-sm font-semibold uppercase tracking-widest text-primary mb-6 flex items-center gap-2">
        <span className="h-1 w-6 bg-primary rounded" />
        Education
      </h2>
      <div className="space-y-5">
        {education.map((edu) => (
          <div key={edu.id} className="group">
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3 mb-2">
              <div className="flex-1">
                <h3 className="text-lg font-bold text-foreground">{edu.degree}</h3>
                <p className="text-primary font-medium">{edu.institution}</p>
                {edu.field && (
                  <p className="text-sm text-muted-foreground mt-0.5">{edu.field}</p>
                )}
              </div>
              <div className="text-right text-sm text-muted-foreground whitespace-nowrap">
                <p className="font-medium text-foreground">
                  {formatDate(edu.startDate)} – {formatDate(edu.endDate)}
                </p>
                {edu.location && <p className="mt-0.5 flex items-center justify-end gap-1"><MapPin className="h-3 w-3" /> {edu.location}</p>}
                {edu.gpa && <p className="mt-0.5">GPA: {edu.gpa}</p>}
              </div>
            </div>
            {edu.description.length > 0 && (
              <ul className="space-y-2 list-disc list-inside text-sm text-muted-foreground pl-2">
                {edu.description.map((desc, i) => (
                  <li key={i}>{desc}</li>
                ))}
              </ul>
            )}
            {edu.id !== education[education.length - 1]?.id && (
              <div className="h-[1px] bg-border mt-4" />
            )}
          </div>
        ))}
      </div>
      <div className="h-[1px] bg-border mt-6" />
    </div>
  );
}

function renderSkills(skills: ResumeData['skills']) {
  if (!skills.length) return null;

  const categorized = skills.reduce((acc, skill) => {
    const cat = skill.category || 'technical';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(skill);
    return acc;
  }, {} as Record<string, ResumeData['skills']>);

  return (
    <div className="mb-8">
      <h2 className="text-sm font-semibold uppercase tracking-widest text-primary mb-6 flex items-center gap-2">
        <span className="h-1 w-6 bg-primary rounded" />
        Skills
      </h2>
      <div className="space-y-5">
        {Object.entries(categorized).map(([category, catSkills]) => (
          <div key={category}>
            <h4 className="font-medium text-foreground mb-3 capitalize">{skillCategories[category as keyof typeof skillCategories] || category}</h4>
            <div className="flex flex-wrap gap-2">
              {catSkills.map((skill) => (
                <span
                  key={skill.id}
                  className="chip-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-full border"
                >
                  {skill.name}
                  <span className="chip-primary-strong text-[10px] px-1.5 py-0.5 rounded-full border">
                    {proficiencyLabels[skill.proficiency as keyof typeof proficiencyLabels] || skill.proficiency}
                  </span>
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="h-[1px] bg-border mt-6" />
    </div>
  );
}

function renderProjects(projects: ResumeData['projects']) {
  if (!projects.length) return null;

  return (
    <div className="mb-8">
      <h2 className="text-sm font-semibold uppercase tracking-widest text-primary mb-6 flex items-center gap-2">
        <span className="h-1 w-6 bg-primary rounded" />
        Projects
      </h2>
      <div className="space-y-5">
        {projects.map((proj) => (
          <div key={proj.id} className="group">
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3 mb-2">
              <div className="flex-1">
                <h3 className="text-lg font-bold text-foreground">{proj.name}</h3>
                {proj.description && <p className="text-sm text-muted-foreground mt-1">{proj.description}</p>}
                {proj.technologies.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {proj.technologies.map((tech, i) => (
                      <span
                        key={i}
                        className="text-xs px-2 py-1 bg-muted rounded text-muted-foreground border border-border"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div className="text-right text-sm text-muted-foreground whitespace-nowrap">
                {proj.link && (
                  <a
                    href={toExternalHref(proj.link)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary underline underline-offset-2 mb-1 block"
                  >
                    🔗 Live Demo
                  </a>
                )}
                {proj.github && (
                  <a
                    href={toExternalHref(proj.github)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary underline underline-offset-2 mb-1 block"
                  >
                    💻 GitHub
                  </a>
                )}
                {proj.startDate || proj.endDate && (
                  <p className="font-medium text-foreground">
                    {formatDate(proj.startDate)} – {formatDate(proj.endDate)}
                  </p>
                )}
              </div>
            </div>
            {proj.id !== projects[projects.length - 1]?.id && (
              <div className="h-[1px] bg-border mt-4" />
            )}
          </div>
        ))}
      </div>
      <div className="h-[1px] bg-border mt-6" />
    </div>
  );
}

function renderCertifications(certifications: ResumeData['certifications']) {
  if (!certifications.length) return null;

  return (
    <div className="mb-8">
      <h2 className="text-sm font-semibold uppercase tracking-widest text-primary mb-6 flex items-center gap-2">
        <span className="h-1 w-6 bg-primary rounded" />
        Certifications
      </h2>
      <div className="space-y-4">
        {certifications.map((cert) => (
          <div key={cert.id} className="surface-muted p-4 rounded-xl border">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h3 className="font-bold text-foreground">{cert.name}</h3>
                <p className="text-sm text-primary font-medium">{cert.issuer}</p>
              </div>
              <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
                {cert.date && <span className="flex items-center gap-1">📅 {formatDate(cert.date)}</span>}
                {cert.expiryDate && <span className="flex items-center gap-1">⏰ Expires: {formatDate(cert.expiryDate)}</span>}
                {cert.credentialId && <span className="flex items-center gap-1">ID: {cert.credentialId}</span>}
                {cert.url && (
                  <a
                    href={toExternalHref(cert.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary underline underline-offset-2 flex items-center gap-1"
                  >
                    Verify <span className="text-xs">↗</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="h-[1px] bg-border mt-6" />
    </div>
  );
}

function renderLanguages(languages: ResumeData['languages']) {
  if (!languages.length) return null;

  return (
    <div className="mb-8">
      <h2 className="text-sm font-semibold uppercase tracking-widest text-primary mb-6 flex items-center gap-2">
        <span className="h-1 w-6 bg-primary rounded" />
        Languages
      </h2>
      <div className="flex flex-wrap gap-4">
        {languages.map((lang) => (
          <div key={lang.id} className="surface-muted flex items-center gap-2 px-4 py-2 rounded-xl border">
            <span className="font-medium text-foreground">{lang.name}</span>
            <span className="chip-primary text-xs px-2 py-0.5 rounded-full border">
              {languageProficiencyLabels[lang.proficiency as keyof typeof languageProficiencyLabels] || lang.proficiency}
            </span>
          </div>
        ))}
      </div>
      <div className="h-[1px] bg-border mt-6" />
    </div>
  );
}

function ResumeContent({ data }: { data: ResumeData }) {
  const hasContent = sectionOrder.some((section) => {
    const value = data[section];
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === 'object' && value !== null) return Object.values(value).some((v) => v);
    return !!value;
  });

  if (!hasContent) {
    return (
      <div className="flex flex-col items-center justify-center h-[500px] text-center text-muted-foreground">
        <div className="h-24 w-24 rounded-full bg-primary/10 flex items-center justify-center mb-6">
          <FileText className="h-10 w-10 text-primary" />
        </div>
        <h3 className="text-lg font-medium text-foreground mb-2">Your resume is empty</h3>
        <p className="max-w-xs text-muted-foreground">
          Start answering the questionnaire to build your resume. It will appear here in real-time.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-0">
      {renderPersonalInfo(data.personalInfo)}
      {renderSummary(data.summary)}
      {renderExperience(data.experience)}
      {renderEducation(data.education)}
      {renderSkills(data.skills)}
      {renderProjects(data.projects)}
      {renderCertifications(data.certifications)}
      {renderLanguages(data.languages)}
    </div>
  );
}

export function ResumePreview() {
  const { resume, updateResume } = useResumeStore();
  const accentColor = resume.accentColor || '#4f46e5';

  const pageRef = React.useRef<HTMLDivElement>(null);
  const [isDownloading, setIsDownloading] = React.useState(false);

  React.useEffect(() => {
    const element = pageRef.current;
    if (!element) return;

    let unregister: (() => void) | undefined;

    const sync = () => {
      const visible = element.getClientRects().length > 0 && element.offsetParent !== null;
      if (visible && !unregister) {
        unregister = registerPdfPrintElement(element);
      } else if (!visible && unregister) {
        unregister();
        unregister = undefined;
      }
    };

    sync();
    window.addEventListener('resize', sync);
    return () => {
      window.removeEventListener('resize', sync);
      unregister?.();
    };
  }, []);

  const handleDownloadPDF = async () => {
    try {
      setIsDownloading(true);
      await downloadResumePDF(resume);
    } catch (error) {
      console.error('PDF download error:', error);
      alert(error instanceof Error ? error.message : 'Failed to download PDF. Please try again.');
    } finally {
      setIsDownloading(false);
    }
  };

  const hasContent = sectionOrder.some((section) => {
    const value = resume[section];
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === 'object' && value !== null) return Object.values(value).some((v) => v);
    return !!value;
  });

  return (
    <Card className="h-full flex flex-col bg-background border-border shadow-sm">
      <CardHeader className="flex-shrink-0 pb-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="text-lg">Live Resume Preview</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Updates automatically as you build your resume
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleDownloadPDF}
            disabled={!hasContent || isDownloading}
            aria-label="Download resume PDF"
            className="gap-1.5 rounded-full border-primary/30 text-primary hover:bg-primary/5 hover:text-primary"
          >
            <Download className={cn('h-4 w-4', isDownloading && 'animate-pulse')} />
            <span>{isDownloading ? 'Preparing…' : 'Download PDF'}</span>
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Accent
          </span>
          {ACCENT_PRESETS.map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => updateResume({ accentColor: color })}
              aria-label={`Set accent color ${color}`}
              aria-pressed={accentColor.toLowerCase() === color.toLowerCase()}
              className={cn(
                'h-6 w-6 rounded-full border transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                accentColor.toLowerCase() === color.toLowerCase()
                  ? 'border-transparent ring-2 ring-primary ring-offset-2'
                  : 'border-border'
              )}
              style={{ backgroundColor: color }}
            />
          ))}
          <label className="ml-1 inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full border border-border px-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground">
            <input
              type="color"
              value={accentColor}
              onChange={(event) => updateResume({ accentColor: event.target.value })}
              aria-label="Pick a custom accent color"
              className="h-4 w-4 cursor-pointer appearance-none rounded-full border-0 bg-transparent p-0 [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded-full [&::-webkit-color-swatch]:border-0"
            />
            Custom
          </label>
        </div>
      </CardHeader>
      <CardContent className="relative flex-1 overflow-hidden p-0">
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-32 bg-gradient-to-b from-primary/10 to-transparent" />
        <ScrollArea className="h-full">
          <div className="scene px-3 py-6 sm:px-6">
            <div className="mx-auto max-w-2xl">
              {/* Printable resume page */}
              <div
                ref={pageRef}
                className="resume-page relative rounded-2xl p-8 md:p-12 min-h-[800px] print:bg-white print:shadow-none print:border-none"
                style={
                  {
                    '--primary': accentColor,
                    '--ring': accentColor,
                    '--accent-soft': hexToRgba(accentColor, 0.1),
                    '--accent-soft-strong': hexToRgba(accentColor, 0.15),
                    '--accent-border': hexToRgba(accentColor, 0.2),
                  } as React.CSSProperties
                }
              >
                <ResumeContent data={resume} />
              </div>
            </div>
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
