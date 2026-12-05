import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ResumeData, ChatMessage, DEFAULT_RESUME, QuestionnaireState, DEFAULT_QUESTIONNAIRE } from '@/types/resume';

interface ResumeState {
  resume: ResumeData;
  chatHistory: ChatMessage[];
  isLoading: boolean;
  error: string | null;
  questionnaire: QuestionnaireState;

  // Resume actions
  setResume: (resume: ResumeData) => void;
  updateResume: (updates: Partial<ResumeData>) => void;
  addChatMessage: (message: ChatMessage) => void;
  setChatHistory: (history: ChatMessage[]) => void;
  clearChatHistory: () => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  reset: () => void;

  // Questionnaire actions
  setQuestionnaire: (questionnaire: QuestionnaireState) => void;
  updateQuestionnaire: (updates: Partial<QuestionnaireState>) => void;
  setSectionData: (section: string, data: any) => void;
  setMultiEntryCounters: (counters: Record<string, number>) => void;
  setMultiEntryCurrent: (current: Record<string, number>) => void;
  setMultiEntryFieldIndex: (index: Record<string, number>) => void;
  completeSection: (section: string) => void;
  completeQuestionnaire: () => void;
  buildResumeFromQuestionnaire: (sectionData: Record<string, any>) => ResumeData;
  buildLiveResume: () => void;
}

export const useResumeStore = create<ResumeState>()(
  persist(
    (set, get) => ({
      resume: DEFAULT_RESUME,
      chatHistory: [],
      isLoading: false,
      error: null,
      questionnaire: DEFAULT_QUESTIONNAIRE,

      setResume: (resume) => set({ resume }),

      updateResume: (updates) => set((state) => ({
        resume: { ...state.resume, ...updates }
      })),

      addChatMessage: (message) => set((state) => ({
        chatHistory: [...state.chatHistory, message]
      })),

      setChatHistory: (history) => set({ chatHistory: history }),

      clearChatHistory: () => set({ chatHistory: [] }),

      setLoading: (loading) => set({ isLoading: loading }),

      setError: (error) => set({ error }),

      reset: () => set({
        resume: DEFAULT_RESUME,
        chatHistory: [],
        isLoading: false,
        error: null,
        questionnaire: DEFAULT_QUESTIONNAIRE,
      }),

      setQuestionnaire: (questionnaire) => set({ questionnaire }),

      updateQuestionnaire: (updates) => set((state) => ({
        questionnaire: { ...state.questionnaire, ...updates }
      })),

      setSectionData: (section, data) => set((state) => ({
        questionnaire: {
          ...state.questionnaire,
          sectionData: { ...state.questionnaire.sectionData, [section]: data },
        },
      })),

      setMultiEntryCounters: (counters) => set((state) => ({
        questionnaire: {
          ...state.questionnaire,
          multiEntryCounters: { ...state.questionnaire.multiEntryCounters, ...counters },
        },
      })),

      setMultiEntryCurrent: (current) => set((state) => ({
        questionnaire: {
          ...state.questionnaire,
          multiEntryCurrent: { ...state.questionnaire.multiEntryCurrent, ...current },
        },
      })),

      setMultiEntryFieldIndex: (index) => set((state) => ({
        questionnaire: {
          ...state.questionnaire,
          multiEntryFieldIndex: { ...state.questionnaire.multiEntryFieldIndex, ...index },
        },
      })),

      completeSection: (section) => set((state) => {
        const completed = state.questionnaire.completedSections.includes(section)
          ? state.questionnaire.completedSections
          : [...state.questionnaire.completedSections, section];
        return {
          questionnaire: {
            ...state.questionnaire,
            completedSections: completed,
            currentSectionIndex: state.questionnaire.currentSectionIndex + 1,
            currentQuestionIndex: 0,
          },
        };
      }),

      completeQuestionnaire: () => set((state) => ({
        questionnaire: {
          ...state.questionnaire,
          isCompleted: true,
        },
      })),

      buildLiveResume: () => set((state) => {
        const builtResume = state.buildResumeFromQuestionnaire(state.questionnaire.sectionData);
        return { resume: builtResume };
      }),

      buildResumeFromQuestionnaire: (sectionData) => {
        const resume: ResumeData = {
          ...DEFAULT_RESUME,
          accentColor: get().resume.accentColor || DEFAULT_RESUME.accentColor,
        };

        // Personal Info
        if (sectionData.personalInfo) {
          resume.personalInfo = {
            ...resume.personalInfo,
            ...sectionData.personalInfo,
          };
        }

        // Summary
        if (sectionData.summary) {
          resume.summary = sectionData.summary.summary || '';
        }

        // Experience
        if (sectionData.experience) {
          const count = sectionData.experience.count || 0;
          const experiences = [];
          for (let i = 0; i < count; i++) {
            const exp = sectionData.experience[`entry_${i}`] || {};
            if (exp.company || exp.position) {
              experiences.push({
                id: crypto.randomUUID(),
                company: exp.company || '',
                position: exp.position || '',
                location: exp.location || '',
                startDate: exp.startDate || '',
                endDate: exp.endDate || '',
                current: exp.current === 'true' || exp.current === true,
                description: exp.description ? [exp.description] : [],
              });
            }
          }
          resume.experience = experiences;
        }

        // Education
        if (sectionData.education) {
          const count = sectionData.education.count || 0;
          const educations = [];
          for (let i = 0; i < count; i++) {
            const edu = sectionData.education[`entry_${i}`] || {};
            if (edu.institution || edu.degree) {
              educations.push({
                id: crypto.randomUUID(),
                institution: edu.institution || '',
                degree: edu.degree || '',
                field: edu.field || '',
                location: edu.location || '',
                startDate: edu.startDate || '',
                endDate: edu.endDate || '',
                gpa: edu.gpa || '',
                description: edu.description ? [edu.description] : [],
              });
            }
          }
          resume.education = educations;
        }

        // Skills
        if (sectionData.skills) {
          const technical = sectionData.skills.technical
            ? sectionData.skills.technical.split(',').map((s: string) => s.trim()).filter((s: string) => s)
            : [];
          const soft = sectionData.skills.soft
            ? sectionData.skills.soft.split(',').map((s: string) => s.trim()).filter((s: string) => s)
            : [];

          const allSkills = [
            ...technical.map((name: string) => ({
              id: crypto.randomUUID(),
              name,
              category: 'technical' as const,
              proficiency: 'intermediate' as const,
            })),
            ...soft.map((name: string) => ({
              id: crypto.randomUUID(),
              name,
              category: 'soft' as const,
              proficiency: 'intermediate' as const,
            })),
          ];
          resume.skills = allSkills;
        }

        // Projects
        if (sectionData.projects) {
          const count = sectionData.projects.count || 0;
          const projects = [];
          for (let i = 0; i < count; i++) {
            const proj = sectionData.projects[`entry_${i}`] || {};
            if (proj.name) {
              projects.push({
                id: crypto.randomUUID(),
                name: proj.name,
                description: proj.description || '',
                technologies: proj.technologies
                  ? proj.technologies.split(',').map((t: string) => t.trim()).filter((t: string) => t)
                  : [],
                link: proj.link || '',
                github: proj.github || '',
                startDate: proj.startDate || '',
                endDate: proj.endDate || '',
              });
            }
          }
          resume.projects = projects;
        }

        // Certifications
        if (sectionData.certifications) {
          const count = sectionData.certifications.count || 0;
          const certifications = [];
          for (let i = 0; i < count; i++) {
            const cert = sectionData.certifications[`entry_${i}`] || {};
            if (cert.name) {
              certifications.push({
                id: crypto.randomUUID(),
                name: cert.name,
                issuer: cert.issuer || '',
                date: cert.date || '',
                expiryDate: cert.expiryDate || '',
                credentialId: cert.credentialId || '',
                url: cert.url || '',
              });
            }
          }
          resume.certifications = certifications;
        }

        // Languages
        if (sectionData.languages) {
          const count = sectionData.languages.count || 0;
          const languages = [];
          for (let i = 0; i < count; i++) {
            const lang = sectionData.languages[`entry_${i}`] || {};
            if (lang.name) {
              languages.push({
                id: crypto.randomUUID(),
                name: lang.name,
                proficiency: (lang.proficiency as 'native' | 'fluent' | 'professional' | 'conversational' | 'basic') || 'professional',
              });
            }
          }
          resume.languages = languages;
        }

        return resume;
      },
    }),
    {
      name: 'resume-builder-storage',
      partialize: (state) => ({
        resume: state.resume,
        chatHistory: state.chatHistory,
        questionnaire: state.questionnaire,
      }),
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<ResumeState> | undefined;
        const chatHistory = (persisted?.chatHistory ?? currentState.chatHistory).map((message) => ({
          ...message,
          timestamp: new Date(message.timestamp as unknown as string),
        }));
        return {
          ...currentState,
          ...persisted,
          chatHistory,
        } as ResumeState;
      },
    }
  )
);
