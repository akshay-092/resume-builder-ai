import { NextRequest, NextResponse } from 'next/server';
import { ResumeData, ChatMessage } from '@/types/resume';
import { sendChatMessage } from '@/lib/ai-service';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { message, resume, chatHistory } = body;

    if (!message || typeof message !== 'string') {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      );
    }

    const currentResume: ResumeData = resume || {
      personalInfo: { fullName: '', email: '', phone: '', location: '', linkedin: '', github: '', portfolio: '', title: '' },
      summary: '',
      experience: [],
      education: [],
      skills: [],
      projects: [],
      certifications: [],
      languages: [],
      accentColor: '#4f46e5',
    };

    const history: ChatMessage[] = chatHistory || [];

    const result = await sendChatMessage(currentResume, history, message);

    return NextResponse.json(result);
  } catch (error) {
    console.error('Chat API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}