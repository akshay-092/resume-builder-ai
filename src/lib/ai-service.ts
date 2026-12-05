import {
  ResumeData,
  ChatMessage,
  Experience,
  Education,
  Skill,
  Project,
  Certification,
  Language,
} from '@/types/resume';

const NVIDIA_API_URL = 'https://integrate.api.nvidia.com/v1/chat/completions';
const DEFAULT_NVIDIA_MODEL = 'nvidia/nemotron-3-ultra-550b-a55b';

interface NvidiaMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface NvidiaResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
}

const SYSTEM_PROMPT = `You are an expert resume editor. The user will ask you to change their resume. You MUST actually apply the change to the resume data — replying that you changed something without updating the data is a failure.

Return exactly ONE JSON object and nothing else (no markdown fences, no text before or after):
{
  "reply": "short conversational confirmation or clarifying question",
  "resume": { ...the complete updated resume object... }
}

Rules:
1. Always return the complete resume object with every section and field preserved.
2. Apply the user's instruction literally. For example, "change my name to John" MUST set personalInfo.fullName to "John".
3. Keep existing ids for existing items. Generate short unique ids for brand-new items.
4. Do not invent facts, do not remove sections, and do not reorder items unless asked.
5. If the request is ambiguous or missing information, ask a brief question in "reply" and return the resume unchanged.
6. Preserve accentColor unless the user explicitly asks to change the resume color.
7. Dates use YYYY-MM-DD when a full date is known, otherwise keep the user's wording.
8. Valid skill categories: technical, soft, language, tool. Valid skill proficiency: beginner, intermediate, advanced, expert. Valid language proficiency: native, fluent, professional, conversational, basic.
9. "reply" will be shown in the chat, so never include JSON or internal reasoning in it.

Resume schema:
- personalInfo: { fullName, email, phone, location, linkedin, github, portfolio, title }
- summary: string
- experience: [{ id, company, position, location, startDate, endDate, current: boolean, description: string[] }]
- education: [{ id, institution, degree, field, location, startDate, endDate, gpa, description: string[] }]
- skills: [{ id, name, category, proficiency }]
- projects: [{ id, name, description, technologies: string[], link, github, startDate, endDate }]
- certifications: [{ id, name, issuer, date, expiryDate, credentialId, url }]
- languages: [{ id, name, proficiency }]
- accentColor: hex string like "#4f46e5"`;

function buildMessages(
  currentResume: ResumeData,
  chatHistory: ChatMessage[],
  userMessage: string
): NvidiaMessage[] {
  const resumeContext = `
Current Resume Data:
${JSON.stringify(currentResume, null, 2)}
`;

  const messages: NvidiaMessage[] = [
    { role: 'system', content: SYSTEM_PROMPT + resumeContext },
  ];

  // Add recent chat history (last 10 messages)
  const recentHistory = chatHistory.slice(-10);
  for (const msg of recentHistory) {
    messages.push({ role: msg.role, content: msg.content });
  }

  // Add current user message
  messages.push({ role: 'user', content: userMessage });

  return messages;
}

export async function sendChatMessage(
  currentResume: ResumeData,
  chatHistory: ChatMessage[],
  userMessage: string
): Promise<{ response: string; updatedResume: ResumeData }> {
  try {
    const apiKey = process.env.NVIDIA_API_KEY;

    if (!apiKey) {
      console.warn('NVIDIA_API_KEY is not set; using the local fallback editor');
      return simulateAIResponse(currentResume, chatHistory, userMessage);
    }

    const messages = buildMessages(currentResume, chatHistory, userMessage);
    const model = process.env.NVIDIA_MODEL || DEFAULT_NVIDIA_MODEL;

    const response = await fetch(NVIDIA_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.2,
        max_tokens: 4096,
        top_p: 0.9,
      }),
      signal: AbortSignal.timeout(60_000),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('NVIDIA API error:', error);
      return simulateAIResponse(currentResume, chatHistory, userMessage);
    }

    const data: NvidiaResponse = await response.json();
    const aiResponse = data.choices[0]?.message?.content || '';

    if (!aiResponse.trim()) {
      console.error('NVIDIA API returned empty content');
      return simulateAIResponse(currentResume, chatHistory, userMessage);
    }

    return parseAIResponse(aiResponse, currentResume);
  } catch (error) {
    console.error('AI service error:', error);
    return simulateAIResponse(currentResume, chatHistory, userMessage);
  }
}

function simulateAIResponse(
  currentResume: ResumeData,
  chatHistory: ChatMessage[],
  userMessage: string
): { response: string; updatedResume: ResumeData } {
  // Simple keyword-based simulation for demo purposes
  const lowerMessage = userMessage.toLowerCase();
  const updatedResume = { ...currentResume };
  let response = '';

  // Handle greetings
  if (lowerMessage.match(/^(hi|hello|hey|start|begin)/)) {
    response = "Hello! I'm your AI resume builder. Let's create a professional resume together. To get started, could you tell me your full name and what kind of role you're targeting?";
    return { response, updatedResume };
  }

  // Handle name changes (e.g. "change my name in the resume to John")
  if (lowerMessage.includes('name') || lowerMessage.includes('i am') || lowerMessage.includes("i'm") || lowerMessage.includes('call me')) {
    const newName = extractName(userMessage);
    if (newName) {
      updatedResume.personalInfo.fullName = newName;
      response = `Done — I changed your name to "${newName}" in the resume.`;
      return { response, updatedResume };
    }
  }

  // Handle accent color changes
  const colorMatch = userMessage.match(/(?:accent|theme|resume|text)?\s*(?:color|colour)\s*(?:to|as|is)?\s*(#[0-9a-f]{3,6})\b/i);
  if (colorMatch) {
    updatedResume.accentColor = colorMatch[1];
    response = `Done — I changed the resume color to ${colorMatch[1]}.`;
    return { response, updatedResume };
  }

  // Handle email
  if (lowerMessage.includes('email') || lowerMessage.includes('@')) {
    const emailMatch = userMessage.match(/[\w.-]+@[\w.-]+\.\w+/);
    if (emailMatch) {
      updatedResume.personalInfo.email = emailMatch[0];
      response = `Got it! Email saved as ${emailMatch[0]}. What's your phone number and location (city, state/country)?`;
      return { response, updatedResume };
    }
  }

  // Handle phone
  if (lowerMessage.includes('phone') || lowerMessage.match(/\d{3}[-.]?\d{3}[-.]?\d{4}/)) {
    const phoneMatch = userMessage.match(/\d{3}[-.]?\d{3}[-.]?\d{4}/);
    if (phoneMatch) {
      updatedResume.personalInfo.phone = phoneMatch[0];
      response = `Phone number saved! What's your current location (city, state/country)?`;
      return { response, updatedResume };
    }
  }

  // Handle location
  if (lowerMessage.includes('location') || lowerMessage.includes('live in') || lowerMessage.includes('based in')) {
    const locationMatch = userMessage.match(/(?:location|live in|based in)\s+([a-zA-Z\s,]+)/i);
    if (locationMatch) {
      updatedResume.personalInfo.location = locationMatch[1].trim();
      response = `Location saved! Do you have a LinkedIn profile, GitHub, or portfolio website you'd like to include?`;
      return { response, updatedResume };
    }
  }

  // Handle LinkedIn/GitHub/Portfolio
  if (lowerMessage.includes('linkedin') || lowerMessage.includes('github') || lowerMessage.includes('portfolio')) {
    if (lowerMessage.includes('linkedin')) {
      const linkedinMatch = userMessage.match(/linkedin\.com\/in\/[\w-]+/i) || userMessage.match(/linkedin\.com\/[\w-]+/i);
      if (linkedinMatch) updatedResume.personalInfo.linkedin = linkedinMatch[0];
    }
    if (lowerMessage.includes('github')) {
      const githubMatch = userMessage.match(/github\.com\/[\w-]+/i);
      if (githubMatch) updatedResume.personalInfo.github = githubMatch[0];
    }
    if (lowerMessage.includes('portfolio')) {
      const portfolioMatch = userMessage.match(/https?:\/\/[\w.-]+\.\w+/i);
      if (portfolioMatch) updatedResume.personalInfo.portfolio = portfolioMatch[0];
    }
    response = `Links saved! What's your professional title or the role you're targeting (e.g., "Senior Software Engineer", "Marketing Manager")?`;
    return { response, updatedResume };
  }

  // Handle title/role
  if (lowerMessage.includes('title') || lowerMessage.includes('role') || lowerMessage.includes('position') || lowerMessage.includes('targeting')) {
    const titleMatch = userMessage.match(/(?:title|role|position|targeting)\s+(?:(?:in|on)\s+(?:the\s+|my\s+)?resume\s+)?(?:(?:is|as|to|of)\s+)?(.+)/i);
    if (titleMatch) {
      const title = titleMatch[1].replace(/[.!?,;:]+$/g, '').trim();
      if (title) {
        updatedResume.personalInfo.title = title;
        response = `Done — I updated your job title to "${title}" in the resume.`;
        return { response, updatedResume };
      }
    }
  }

  // Handle summary
  if (lowerMessage.includes('summary') || lowerMessage.includes('about me') || lowerMessage.includes('experience') && !lowerMessage.includes('work')) {
    if (userMessage.length > 50) {
      updatedResume.summary = userMessage;
      response = `Excellent! Your professional summary is saved. Now let's add your work experience. Tell me about your most recent job: company name, your position, location, and dates (e.g., "Jan 2022 - Present").`;
      return { response, updatedResume };
    }
  }

  // Handle experience
  if (lowerMessage.includes('work') || lowerMessage.includes('job') || lowerMessage.includes('company') || lowerMessage.includes('experience')) {
    // Simple parsing for demo
    if (userMessage.length > 30) {
      const newExp = {
        id: generateId(),
        company: '',
        position: '',
        location: '',
        startDate: '',
        endDate: '',
        current: false,
        description: [userMessage],
      };
      updatedResume.experience = [...updatedResume.experience, newExp];
      response = `Added a new work experience entry! You can tell me more details like company name, your exact title, dates, and key achievements. Would you like to add another position or move on to education?`;
      return { response, updatedResume };
    }
  }

  // Handle education
  if (lowerMessage.includes('education') || lowerMessage.includes('degree') || lowerMessage.includes('university') || lowerMessage.includes('college') || lowerMessage.includes('school')) {
    if (userMessage.length > 20) {
      const newEdu = {
        id: generateId(),
        institution: '',
        degree: '',
        field: '',
        location: '',
        startDate: '',
        endDate: '',
        gpa: '',
        description: [userMessage],
      };
      updatedResume.education = [...updatedResume.education, newEdu];
      response = `Added education entry! Let me know the institution, degree, field of study, and graduation year. What about skills? Tell me your top technical and soft skills.`;
      return { response, updatedResume };
    }
  }

  // Handle skills
  if (lowerMessage.includes('skill') || lowerMessage.includes('technology') || lowerMessage.includes('proficient') || lowerMessage.includes('know')) {
    const skills = userMessage.split(/[,;]/).map(s => s.trim()).filter(s => s.length > 0);
    for (const skill of skills) {
      if (skill.length > 1) {
        updatedResume.skills.push({
          id: generateId(),
          name: skill,
          category: 'technical',
          proficiency: 'intermediate',
        });
      }
    }
    response = `Added ${skills.length} skills! Any projects you'd like to showcase? Or certifications?`;
    return { response, updatedResume };
  }

  // Handle projects
  if (lowerMessage.includes('project')) {
    const newProj = {
      id: generateId(),
      name: '',
      description: userMessage,
      technologies: [],
      link: '',
      github: '',
      startDate: '',
      endDate: '',
    };
    updatedResume.projects = [...updatedResume.projects, newProj];
    response = `Project added! Tell me the project name, technologies used, and any links. Any certifications or languages to add?`;
    return { response, updatedResume };
  }

  // Handle certifications
  if (lowerMessage.includes('certif') || lowerMessage.includes('license')) {
    const newCert = {
      id: generateId(),
      name: userMessage,
      issuer: '',
      date: '',
      expiryDate: '',
      credentialId: '',
      url: '',
    };
    updatedResume.certifications = [...updatedResume.certifications, newCert];
    response = `Certification noted! Any languages you speak?`;
    return { response, updatedResume };
  }

  // Handle languages
  if (lowerMessage.includes('language') || lowerMessage.includes('speak') || lowerMessage.includes('fluent')) {
    const newLang = {
      id: generateId(),
      name: userMessage,
      proficiency: 'professional' as const,
    };
    updatedResume.languages = [...updatedResume.languages, newLang];
    response = `Language added! Your resume is looking great. You can review it now or continue adding more details. Would you like to download it as a PDF?`;
    return { response, updatedResume };
  }

  // Handle PDF download request
  if (lowerMessage.includes('pdf') || lowerMessage.includes('download') || lowerMessage.includes('export')) {
    response = `Your resume is ready! You can download it as a PDF using the "Download PDF" button in the interface. Would you like me to help you refine any section?`;
    return { response, updatedResume };
  }

  // Default response
  response = "I understand! Could you tell me more about that? For example, are you adding work experience, education, skills, or something else?";
  return { response, updatedResume };
}

const SKILL_CATEGORIES = ['technical', 'soft', 'language', 'tool'] as const;
const SKILL_PROFICIENCIES = ['beginner', 'intermediate', 'advanced', 'expert'] as const;
const LANGUAGE_PROFICIENCIES = ['native', 'fluent', 'professional', 'conversational', 'basic'] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function getString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function getText(value: unknown, fallback = ''): string {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === 'string').join('\n');
  }
  return fallback;
}

function getStringList(value: unknown): string[] | null {
  if (Array.isArray(value)) {
    return value
      .filter((item): item is string => typeof item === 'string')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  if (typeof value === 'string') {
    return value
      .split(/\r?\n/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return null;
}

function getBoolean(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    if (value.toLowerCase() === 'true') return true;
    if (value.toLowerCase() === 'false') return false;
  }
  return fallback;
}

function pickEnum<T extends string>(value: unknown, options: readonly T[], fallback: T): T {
  return typeof value === 'string' && (options as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

function extractJsonObject(text: string): unknown | null {
  const trimmed = text.trim();
  const candidates: string[] = [];
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) candidates.push(fenced[1].trim());
  candidates.push(trimmed);

  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  if (start !== -1 && end > start) candidates.push(trimmed.slice(start, end + 1));

  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate) as unknown;
    } catch {
      // Try the next candidate
    }
  }
  return null;
}

function isResumeLike(value: Record<string, unknown>): boolean {
  return 'personalInfo' in value || 'summary' in value || 'experience' in value;
}

function parseAIResponse(
  content: string,
  currentResume: ResumeData
): { response: string; updatedResume: ResumeData } {
  const parsed = extractJsonObject(content);

  if (isRecord(parsed)) {
    const reply = getString(parsed.reply) || getString(parsed.message);
    const resumeCandidate = isRecord(parsed.resume)
      ? parsed.resume
      : isRecord(parsed.updatedResume)
        ? parsed.updatedResume
        : isRecord(parsed.updated_resume)
          ? parsed.updated_resume
          : null;

    if (resumeCandidate) {
      return {
        response: reply || 'Done — I updated your resume.',
        updatedResume: normalizeResume(resumeCandidate, currentResume),
      };
    }

    if (isResumeLike(parsed)) {
      return {
        response: reply || 'Done — I updated your resume.',
        updatedResume: normalizeResume(parsed, currentResume),
      };
    }

    if (reply) {
      return { response: reply, updatedResume: currentResume };
    }
  }

  const cleaned = content.trim();
  return {
    response: cleaned || "I couldn't process that request. Please rephrase it and try again.",
    updatedResume: currentResume,
  };
}

function normalizeAccent(value: unknown, fallback: string): string {
  if (typeof value === 'string' && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value)) {
    return value;
  }
  return fallback || '#4f46e5';
}

function normalizeResume(candidate: Record<string, unknown>, current: ResumeData): ResumeData {
  const personal = isRecord(candidate.personalInfo) ? candidate.personalInfo : {};

  return {
    personalInfo: {
      fullName: getString(personal.fullName, current.personalInfo.fullName),
      email: getString(personal.email, current.personalInfo.email),
      phone: getString(personal.phone, current.personalInfo.phone),
      location: getString(personal.location, current.personalInfo.location),
      linkedin: getString(personal.linkedin, current.personalInfo.linkedin),
      github: getString(personal.github, current.personalInfo.github),
      portfolio: getString(personal.portfolio, current.personalInfo.portfolio),
      title: getString(personal.title, current.personalInfo.title),
    },
    summary: getText(candidate.summary, current.summary),
    experience: normalizeExperienceList(candidate.experience, current.experience),
    education: normalizeEducationList(candidate.education, current.education),
    skills: normalizeSkillList(candidate.skills, current.skills),
    projects: normalizeProjectList(candidate.projects, current.projects),
    certifications: normalizeCertificationList(candidate.certifications, current.certifications),
    languages: normalizeLanguageList(candidate.languages, current.languages),
    accentColor: normalizeAccent(candidate.accentColor, current.accentColor),
  };
}

function normalizeExperienceList(value: unknown, current: Experience[]): Experience[] {
  if (!Array.isArray(value)) return current;
  return value.filter(isRecord).map((item) => {
    const id = getString(item.id);
    return normalizeExperience(item, id ? current.find((entry) => entry.id === id) : undefined);
  });
}

function normalizeExperience(item: Record<string, unknown>, fallback?: Experience): Experience {
  return {
    id: getString(item.id) || fallback?.id || generateId(),
    company: getString(item.company, fallback?.company ?? ''),
    position: getString(item.position, fallback?.position ?? ''),
    location: getString(item.location, fallback?.location ?? ''),
    startDate: getString(item.startDate, fallback?.startDate ?? ''),
    endDate: getString(item.endDate, fallback?.endDate ?? ''),
    current: getBoolean(item.current, fallback?.current ?? false),
    description: getStringList(item.description) ?? fallback?.description ?? [],
  };
}

function normalizeEducationList(value: unknown, current: Education[]): Education[] {
  if (!Array.isArray(value)) return current;
  return value.filter(isRecord).map((item) => {
    const id = getString(item.id);
    return normalizeEducation(item, id ? current.find((entry) => entry.id === id) : undefined);
  });
}

function normalizeEducation(item: Record<string, unknown>, fallback?: Education): Education {
  return {
    id: getString(item.id) || fallback?.id || generateId(),
    institution: getString(item.institution, fallback?.institution ?? ''),
    degree: getString(item.degree, fallback?.degree ?? ''),
    field: getString(item.field, fallback?.field ?? ''),
    location: getString(item.location, fallback?.location ?? ''),
    startDate: getString(item.startDate, fallback?.startDate ?? ''),
    endDate: getString(item.endDate, fallback?.endDate ?? ''),
    gpa: getString(item.gpa, fallback?.gpa ?? ''),
    description: getStringList(item.description) ?? fallback?.description ?? [],
  };
}

function normalizeSkillList(value: unknown, current: Skill[]): Skill[] {
  if (!Array.isArray(value)) return current;
  return value.filter(isRecord).map((item) => {
    const id = getString(item.id);
    return normalizeSkill(item, id ? current.find((entry) => entry.id === id) : undefined);
  });
}

function normalizeSkill(item: Record<string, unknown>, fallback?: Skill): Skill {
  return {
    id: getString(item.id) || fallback?.id || generateId(),
    name: getString(item.name, fallback?.name ?? ''),
    category: pickEnum(item.category, SKILL_CATEGORIES, fallback?.category ?? 'technical'),
    proficiency: pickEnum(
      item.proficiency,
      SKILL_PROFICIENCIES,
      fallback?.proficiency ?? 'intermediate'
    ),
  };
}

function normalizeProjectList(value: unknown, current: Project[]): Project[] {
  if (!Array.isArray(value)) return current;
  return value.filter(isRecord).map((item) => {
    const id = getString(item.id);
    return normalizeProject(item, id ? current.find((entry) => entry.id === id) : undefined);
  });
}

function normalizeProject(item: Record<string, unknown>, fallback?: Project): Project {
  return {
    id: getString(item.id) || fallback?.id || generateId(),
    name: getString(item.name, fallback?.name ?? ''),
    description: getText(item.description, fallback?.description ?? ''),
    technologies: getStringList(item.technologies) ?? fallback?.technologies ?? [],
    link: getString(item.link, fallback?.link ?? ''),
    github: getString(item.github, fallback?.github ?? ''),
    startDate: getString(item.startDate, fallback?.startDate ?? ''),
    endDate: getString(item.endDate, fallback?.endDate ?? ''),
  };
}

function normalizeCertificationList(value: unknown, current: Certification[]): Certification[] {
  if (!Array.isArray(value)) return current;
  return value.filter(isRecord).map((item) => {
    const id = getString(item.id);
    return normalizeCertification(item, id ? current.find((entry) => entry.id === id) : undefined);
  });
}

function normalizeCertification(
  item: Record<string, unknown>,
  fallback?: Certification
): Certification {
  return {
    id: getString(item.id) || fallback?.id || generateId(),
    name: getString(item.name, fallback?.name ?? ''),
    issuer: getString(item.issuer, fallback?.issuer ?? ''),
    date: getString(item.date, fallback?.date ?? ''),
    expiryDate: getString(item.expiryDate, fallback?.expiryDate ?? ''),
    credentialId: getString(item.credentialId, fallback?.credentialId ?? ''),
    url: getString(item.url, fallback?.url ?? ''),
  };
}

function normalizeLanguageList(value: unknown, current: Language[]): Language[] {
  if (!Array.isArray(value)) return current;
  return value.filter(isRecord).map((item) => {
    const id = getString(item.id);
    return normalizeLanguage(item, id ? current.find((entry) => entry.id === id) : undefined);
  });
}

function normalizeLanguage(item: Record<string, unknown>, fallback?: Language): Language {
  return {
    id: getString(item.id) || fallback?.id || generateId(),
    name: getString(item.name, fallback?.name ?? ''),
    proficiency: pickEnum(
      item.proficiency,
      LANGUAGE_PROFICIENCIES,
      fallback?.proficiency ?? 'professional'
    ),
  };
}

function extractName(userMessage: string): string | null {
  const patterns: RegExp[] = [
    /(?:change|update|set|rename|make|edit|replace)\s+(?:(?:my|the)\s+)?(?:(?:full|resume)\s+)*name(?:\s+(?:in|on)\s+(?:the\s+|my\s+)?resume)?\s+(?:to|as|into|with)\s+(.+)/i,
    /(?:i\s+want|i'd\s+like|i\s+need)\s+(?:my\s+)?(?:full\s+)?name\s+to\s+be\s+(.+)/i,
    /(?:my\s+)?(?:full\s+)?name\s+(?:is|should\s+be|will\s+be)\s+(.+)/i,
    /(?:call\s+me)\s+(.+)/i,
    /(?:i\s+am|i'm)\s+([A-Z][\w.'-]*(?:\s+[A-Z][\w.'-]*)+)/i,
  ];

  for (const pattern of patterns) {
    const match = userMessage.match(pattern);
    if (!match?.[1]) continue;

    const cleaned = match[1]
      .replace(/["'`]/g, '')
      .replace(/\b(?:please|thanks|thank you)\b/gi, '')
      .replace(/[.!?,;:]+$/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (cleaned.length >= 2 && cleaned.length <= 60 && /[a-zA-Z]/.test(cleaned)) {
      return cleaned;
    }
  }

  return null;
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

export async function generateResumePDF(resumeData: ResumeData): Promise<Blob> {
  // This will be implemented in the PDF API route
  const response = await fetch('/api/pdf/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(resumeData),
  });

  if (!response.ok) {
    throw new Error('Failed to generate PDF');
  }

  return response.blob();
}