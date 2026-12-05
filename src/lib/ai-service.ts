import { ResumeData, ChatMessage, DEFAULT_RESUME } from '@/types/resume';

const NVIDIA_API_URL = 'https://integrate.api.nvidia.com/v1/chat/completions';
const NVIDIA_MODEL = 'nvidia/nemotron-3-ultra';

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

const SYSTEM_PROMPT = `You are an expert resume builder AI assistant. Your job is to help users build a professional resume through natural conversation.

You have access to the user's current resume data and can update it based on their input.

When the user provides information, you should:
1. Understand what section they're talking about
2. Extract the relevant information
3. Update the resume data accordingly
4. Respond in a helpful, conversational way
5. Ask follow-up questions if needed

The resume structure includes:
- personalInfo: fullName, email, phone, location, linkedin, github, portfolio, title
- summary: professional summary
- experience: array of jobs (company, position, location, dates, description)
- education: array of education (institution, degree, field, location, dates, gpa, description)
- skills: array of skills (name, category, proficiency)
- projects: array of projects (name, description, technologies, links, dates)
- certifications: array of certifications (name, issuer, date, expiry, credentialId, url)
- languages: array of languages (name, proficiency)

Guidelines:
- Be concise and friendly
- Ask one question at a time if you need clarification
- Confirm what you've understood before updating
- Suggest improvements when appropriate
- Keep responses conversational, not robotic
- If the user says something vague, ask for specifics
- Don't overwhelm with too many questions at once

When updating resume data, you'll receive the current state and return the updated state.`;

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
      // Fallback: simulate AI response for development
      return simulateAIResponse(currentResume, chatHistory, userMessage);
    }

    const messages = buildMessages(currentResume, chatHistory, userMessage);

    const response = await fetch(NVIDIA_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: NVIDIA_MODEL,
        messages,
        temperature: 0.7,
        max_tokens: 2048,
        top_p: 0.9,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('NVIDIA API error:', error);
      return simulateAIResponse(currentResume, chatHistory, userMessage);
    }

    const data: NvidiaResponse = await response.json();
    const aiResponse = data.choices[0]?.message?.content || 'I apologize, but I couldn\'t generate a response. Please try again.';

    // Try to extract updated resume from AI response
    const updatedResume = extractResumeFromResponse(aiResponse, currentResume);

    return { response: aiResponse, updatedResume };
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
  let updatedResume = { ...currentResume };
  let response = '';

  // Handle greetings
  if (lowerMessage.match(/^(hi|hello|hey|start|begin)/)) {
    response = "Hello! I'm your AI resume builder. Let's create a professional resume together. To get started, could you tell me your full name and what kind of role you're targeting?";
    return { response, updatedResume };
  }

  // Handle name
  if (lowerMessage.includes('name') || lowerMessage.includes('i am') || lowerMessage.includes("i'm")) {
    const nameMatch = userMessage.match(/(?:name is|i am|i'm|call me)\s+([a-zA-Z\s]+)/i);
    if (nameMatch) {
      updatedResume.personalInfo.fullName = nameMatch[1].trim();
      response = `Great! I've noted your name as "${nameMatch[1].trim()}". What's your email address and phone number?`;
      return { response, updatedResume };
    }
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
    const titleMatch = userMessage.match(/(?:title|role|position|targeting)\s+(?:is|as)?\s*([a-zA-Z\s]+)/i);
    if (titleMatch) {
      updatedResume.personalInfo.title = titleMatch[1].trim();
      response = `Perfect! Now, let's work on your professional summary. Tell me about your key strengths, years of experience, and what makes you unique in 2-3 sentences.`;
      return { response, updatedResume };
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

function extractResumeFromResponse(response: string, currentResume: ResumeData): ResumeData {
  // Try to parse JSON from response if AI returns structured data
  try {
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      if (parsed.personalInfo || parsed.summary || parsed.experience) {
        return { ...currentResume, ...parsed };
      }
    }
  } catch {
    // Ignore parsing errors
  }
  return currentResume;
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