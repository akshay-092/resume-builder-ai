'use client';

import * as React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  RefreshCw,
  User,
  Bot,
  Send,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useResumeStore } from '@/lib/store';
import {
  SECTION_ORDER,
  SECTION_LABELS,
  SECTION_ICONS,
  Question,
  getQuestionsForSection,
} from '@/lib/questions';
import { ResumeData } from '@/types/resume';
import { cn } from '@/lib/utils';

const MULTI_ENTRY_SECTIONS: (keyof ResumeData)[] = [
  'experience',
  'education',
  'projects',
  'certifications',
  'languages',
];

type EntryData = Record<string, string>;
type SectionStore = Record<string, string | number | EntryData | undefined>;

// Reads a value from a single section's data map (not the whole questionnaire).
function getSectionValue(sectionData: SectionStore, fieldId: string, entryIndex?: number): string {
  if (!sectionData) return '';

  if (entryIndex !== undefined) {
    const entry = sectionData[`entry_${entryIndex}`];
    if (entry && typeof entry === 'object') {
      return entry[fieldId] || '';
    }
    return '';
  }

  const direct = sectionData[fieldId];
  if (typeof direct === 'string') return direct;
  if (typeof direct === 'number') return String(direct);
  return '';
}

function formatAnswer(question: Question, value: string): string {
  if (!value) return '';
  if (question.type === 'boolean') return value === 'true' ? 'Yes' : 'No';
  if (question.field === 'count') return `${value} ${value === '1' ? 'entry' : 'entries'}`;
  if (question.type === 'select') return value.charAt(0).toUpperCase() + value.slice(1);
  return value;
}

function AssistantAvatar() {
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primary/60 text-primary-foreground shadow-lg shadow-primary/25">
      <Bot className="h-4 w-4" />
    </div>
  );
}

function UserAvatar() {
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
      <User className="h-4 w-4" />
    </div>
  );
}

interface FieldInputProps {
  question: Question;
  value: string;
  onChange: (fieldId: string, value: string) => void;
}

function FieldInput({ question, value, onChange }: FieldInputProps) {
  const handleChange = (val: string) => onChange(question.field, val);

  if (question.type === 'textarea') {
    return (
      <Textarea
        value={value}
        onChange={(e) => handleChange(e.target.value)}
        placeholder={question.placeholder}
        rows={3}
        className="w-full min-h-[96px] resize-none rounded-xl border-border bg-background"
      />
    );
  }

  if (question.type === 'select' && question.options) {
    return (
      <select
        value={value}
        onChange={(e) => handleChange(e.target.value)}
        className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
      >
        <option value="">Select an option</option>
        {question.options.map((opt) => (
          <option key={opt} value={opt}>
            {opt.charAt(0).toUpperCase() + opt.slice(1)}
          </option>
        ))}
      </select>
    );
  }

  if (question.type === 'boolean') {
    return (
      <div className="flex items-center gap-4">
        <label className="flex cursor-pointer select-none items-center gap-2">
          <input
            type="radio"
            name={question.id}
            value="true"
            checked={value === 'true'}
            onChange={() => handleChange('true')}
            className="form-radio text-primary"
          />
          Yes
        </label>
        <label className="flex cursor-pointer select-none items-center gap-2">
          <input
            type="radio"
            name={question.id}
            value="false"
            checked={value === 'false'}
            onChange={() => handleChange('false')}
            className="form-radio text-muted-foreground"
          />
          No
        </label>
      </div>
    );
  }

  return (
    <Input
      type={question.type}
      value={value}
      onChange={(e) => handleChange(e.target.value)}
      placeholder={question.placeholder}
      className="w-full rounded-xl"
    />
  );
}

export function Questionnaire() {
  const {
    questionnaire,
    setSectionData,
    updateQuestionnaire,
    completeSection,
    setMultiEntryCounters,
    setMultiEntryCurrent,
    setMultiEntryFieldIndex,
    buildLiveResume,
  } = useResumeStore();

  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => {
    setMounted(true);
  }, []);

  const currentSection = SECTION_ORDER[questionnaire.currentSectionIndex];
  const sectionQuestions = currentSection ? getQuestionsForSection(currentSection) : [];
  const currentQuestion = sectionQuestions[questionnaire.currentQuestionIndex];

  const isMultiEntry = MULTI_ENTRY_SECTIONS.includes(currentSection);

  const multiEntryCount = questionnaire.multiEntryCounters[currentSection || ''] || 0;
  const multiEntryCurrent = questionnaire.multiEntryCurrent[currentSection || ''] || 0;
  const sectionData = (questionnaire.sectionData[currentSection || ''] || {}) as SectionStore;

  // A multi-entry section is in progress once a count has been chosen and the
  // section isn't finished yet. Derived from the store so it also survives a refresh.
  const isMultiEntryFlow =
    multiEntryCount > 0 &&
    !questionnaire.completedSections.includes(currentSection || '');

  const scrollRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
  }, [
    questionnaire.currentSectionIndex,
    questionnaire.currentQuestionIndex,
    multiEntryCurrent,
    isMultiEntryFlow,
  ]);

  // Reset invalid state from persisted storage (e.g., indices out of bounds)
  // Must be before any early returns to maintain hooks order
  React.useEffect(() => {
    if (
      questionnaire.currentSectionIndex < 0 ||
      questionnaire.currentSectionIndex >= SECTION_ORDER.length ||
      questionnaire.currentQuestionIndex < 0
    ) {
      useResumeStore.getState().updateQuestionnaire({
        currentSectionIndex: 0,
        currentQuestionIndex: 0,
        completedSections: [],
        isCompleted: false,
        sectionData: {},
        multiEntryCounters: {},
        multiEntryCurrent: {},
        multiEntryFieldIndex: {},
      });
    }
  }, [questionnaire.currentSectionIndex, questionnaire.currentQuestionIndex]);

  if (!mounted) {
    return (
      <div className="flex h-full min-h-0 flex-col overflow-hidden border-border bg-background shadow-sm">
        <div className="shrink-0 border-b border-border bg-card/70 px-4 py-4 backdrop-blur">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/10 text-xl">👤</div>
              <div>
                <h2 className="text-sm font-bold leading-tight text-foreground">Loading...</h2>
                <p className="text-xs text-muted-foreground">Initializing questionnaire</p>
              </div>
            </div>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-5 sm:px-4 flex items-center justify-center">
          <div className="h-8 w-8 animate-spin border-2 border-primary border-t-transparent rounded-full" />
        </div>
        <div className="shrink-0 border-t border-border bg-background/90 p-3 backdrop-blur-md sm:p-4">
          <div className="mx-auto flex max-w-4xl items-center gap-3">
            <div className="flex flex-1 items-center gap-2">
              <div className="flex-1 h-11 bg-muted rounded-xl" />
              <div className="h-11 w-11 bg-muted rounded-xl shrink-0" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Progress is based on completed sections plus partial progress in the current one.
  const sectionFraction = sectionQuestions.length
    ? (questionnaire.currentQuestionIndex + (isMultiEntryFlow ? 0 : 1)) / sectionQuestions.length
    : 0;
  const overallProgress = Math.min(
    100,
    Math.round(
      ((questionnaire.completedSections.length + sectionFraction) / SECTION_ORDER.length) * 100
    )
  );

  const isQuestionnaireComplete = questionnaire.isCompleted;

  // Never return null unless questionnaire is explicitly completed
  if (isQuestionnaireComplete) {
    return null;
  }

  // Fallback: if somehow currentSection or currentQuestion is invalid, show loading
  if (!currentSection || !currentQuestion) {
    return (
      <div className="flex h-full min-h-0 flex-col overflow-hidden border-border bg-background shadow-sm">
        <div className="shrink-0 border-b border-border bg-card/70 px-4 py-4 backdrop-blur">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/10 text-xl">👤</div>
              <div>
                <h2 className="text-sm font-bold leading-tight text-foreground">Loading...</h2>
                <p className="text-xs text-muted-foreground">Initializing questionnaire</p>
              </div>
            </div>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-5 sm:px-4 flex items-center justify-center">
          <div className="h-8 w-8 animate-spin border-2 border-primary border-t-transparent rounded-full" />
        </div>
        <div className="shrink-0 border-t border-border bg-background/90 p-3 backdrop-blur-md sm:p-4">
          <div className="mx-auto flex max-w-4xl items-center gap-3">
            <div className="flex flex-1 items-center gap-2">
              <div className="flex-1 h-11 bg-muted rounded-xl" />
              <div className="h-11 w-11 bg-muted rounded-xl shrink-0" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  const handleInputChange = (fieldId: string, value: string) => {
    if (isMultiEntryFlow) {
      const entryKey = `entry_${multiEntryCurrent}`;
      const existing = sectionData[entryKey];
      const entryData: EntryData =
        existing && typeof existing === 'object' ? { ...existing } : {};
      entryData[fieldId] = value;
      setSectionData(currentSection || '', { ...sectionData, [entryKey]: entryData });
    } else {
      setSectionData(currentSection || '', { ...sectionData, [fieldId]: value });
    }
    buildLiveResume();
  };

  const handleCountSelect = () => {
    const val = getSectionValue(sectionData, currentQuestion?.field || '');
    if (!val) return;
    const count = parseInt(val, 10);
    if (!Number.isFinite(count) || count < 1) return;
    startMultiEntry(count);
    updateQuestionnaire({ currentQuestionIndex: questionnaire.currentQuestionIndex + 1 });
  };

  const goToNextQuestion = () => {
    const currentVal = getSectionValue(sectionData, currentQuestion?.field || '');
    if (currentQuestion?.required && !currentVal) return;

    if (questionnaire.currentQuestionIndex < sectionQuestions.length - 1) {
      updateQuestionnaire({ currentQuestionIndex: questionnaire.currentQuestionIndex + 1 });
    } else {
      completeSection(currentSection as keyof ResumeData);
    }
  };

  const goToPreviousQuestion = () => {
    if (questionnaire.currentQuestionIndex > 0) {
      updateQuestionnaire({ currentQuestionIndex: questionnaire.currentQuestionIndex - 1 });
    }
  };

  const startMultiEntry = (count: number) => {
    const fresh = (useResumeStore.getState().questionnaire.sectionData[currentSection || ''] ||
      {}) as SectionStore;
    setMultiEntryCounters({ [currentSection!]: count });
    setMultiEntryCurrent({ [currentSection!]: 0 });
    setMultiEntryFieldIndex({ [currentSection!]: 0 });
    setSectionData(currentSection || '', { ...fresh, count });
  };

  const finishQuestionnaire = () => {
    const store = useResumeStore.getState();
    const builtResume = store.buildResumeFromQuestionnaire(store.questionnaire.sectionData);
    store.setResume(builtResume);
    store.completeQuestionnaire();
  };

  const addMultiEntryItem = () => {
    const store = useResumeStore.getState();
    const fresh = (store.questionnaire.sectionData[currentSection || ''] || {}) as SectionStore;
    const entryKey = `entry_${multiEntryCurrent}`;
    const entryData: EntryData = {};
    sectionQuestions.forEach((q) => {
      if (q.field !== 'count') {
        const val = getSectionValue(fresh, q.field, multiEntryCurrent);
        if (val) {
          entryData[q.field] = val;
        }
      }
    });

    setSectionData(currentSection || '', { ...fresh, [entryKey]: entryData });
    buildLiveResume();

    const nextIndex = multiEntryCurrent + 1;
    if (nextIndex >= multiEntryCount) {
      if (questionnaire.currentSectionIndex >= SECTION_ORDER.length - 1) {
        finishQuestionnaire();
      } else {
        completeSection(currentSection as keyof ResumeData);
      }
    } else {
      setMultiEntryCurrent({ [currentSection!]: nextIndex });
      setMultiEntryFieldIndex({ [currentSection!]: 0 });
    }
  };

  const isLastQuestion = questionnaire.currentQuestionIndex >= sectionQuestions.length - 1;
  const isLastSection = questionnaire.currentSectionIndex >= SECTION_ORDER.length - 1;

  const answeredTranscript = sectionQuestions
    .slice(0, questionnaire.currentQuestionIndex)
    .filter((q) => q.field !== 'count' || getSectionValue(sectionData, q.field));

  const primaryField = sectionQuestions.find((q) => q.field !== 'count');
  const canSaveEntry = primaryField
    ? !!getSectionValue(sectionData, primaryField.field, multiEntryCurrent)
    : true;

  return (
    <Card className="flex h-full min-h-0 flex-col overflow-hidden border-border bg-background shadow-sm">
      {/* Chat header */}
      <div className="shrink-0 border-b border-border bg-card/70 px-4 py-4 backdrop-blur">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/10 text-xl">
              {SECTION_ICONS[currentSection]}
            </div>
            <div>
              <h2 className="text-sm font-bold leading-tight text-foreground">
                {SECTION_LABELS[currentSection]}
              </h2>
              <p className="text-xs text-muted-foreground">
                {isMultiEntryFlow
                  ? `Entry ${multiEntryCurrent + 1} of ${multiEntryCount}`
                  : `Question ${questionnaire.currentQuestionIndex + 1} of ${sectionQuestions.length}`}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Conversation */}
      <div ref={scrollRef} className="custom-scrollbar min-h-0 flex-1 overflow-y-auto px-3 py-5 sm:px-4">
        <div className="mx-auto max-w-4xl space-y-4">
          {/* Section intro */}
          <div className="flex items-start gap-3 animate-chat-in">
            <AssistantAvatar />
            <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-muted px-4 py-3 text-sm text-foreground">
              <p className="font-medium">
                Let&apos;s build your {SECTION_LABELS[currentSection].toLowerCase()}.
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Answer a few quick questions — everything updates in the preview instantly.
              </p>
            </div>
          </div>

          {/* Previous answers in this section */}
          {answeredTranscript.map((q) => {
            const raw = getSectionValue(sectionData, q.field);
            return (
              <div key={q.id} className="flex flex-row-reverse items-start gap-3 animate-chat-in">
                <UserAvatar />
                <div className="max-w-[85%] rounded-2xl rounded-tr-none bg-primary px-4 py-3 text-sm text-primary-foreground text-right">
                  <p className="font-medium">{formatAnswer(q, raw)}</p>
                  <p className="mt-0.5 text-xs opacity-70">{q.question}</p>
                </div>
              </div>
            );
          })}

          {/* Multi-entry form (for experience, education, etc.) */}
          {isMultiEntryFlow && multiEntryCount > 0 && (
            <MultiEntryForm />
          )}

          {/* Current question (only when NOT in multi-entry flow) */}
          {!isMultiEntryFlow && currentQuestion && currentQuestion.field !== 'count' && (
            <div className="flex items-start gap-3 animate-chat-in">
              <AssistantAvatar />
              <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-muted px-4 py-3 text-sm text-foreground">
                <p className="font-medium">{currentQuestion.question}</p>
                {currentQuestion.example && (
                  <p className="mt-1 text-xs text-muted-foreground italic">
                    Example: {currentQuestion.example}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Count question display (for initial count selection) */}
          {currentQuestion && currentQuestion.field === 'count' && !isMultiEntryFlow && (
            <div className="flex items-start gap-3 animate-chat-in">
              <AssistantAvatar />
              <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-muted px-4 py-3 text-sm text-foreground">
                <p className="font-medium">{currentQuestion.question}</p>
                {currentQuestion.options && (
                  <p className="mt-1 text-xs text-muted-foreground italic">
                    Options: {currentQuestion.options.join(' • ')}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Composer footer */}
      <div className="shrink-0 border-t border-border bg-background/90 p-3 sm:p-4 backdrop-blur-md">
        <div className="mx-auto w-full max-w-4xl">
          {/* Multi-entry form footer */}
          {isMultiEntryFlow && currentQuestion && currentQuestion.field === 'count' && multiEntryCount > 0 && (
            <div className="flex items-end gap-2">
              <Button
                onClick={addMultiEntryItem}
                disabled={!canSaveEntry}
                size="lg"
                className="flex-1 h-11 rounded-xl bg-primary shadow-lg shadow-primary/20"
              >
                {multiEntryCurrent + 1 === multiEntryCount
                  ? isLastSection
                    ? 'Finish'
                    : 'Next Section'
                  : `Save Entry ${multiEntryCurrent + 1}`}
              </Button>
            </div>
          )}

          {/* Normal question footer */}
          {currentQuestion && currentQuestion.field !== 'count' && (
            <div className="flex items-end gap-2">
              <FieldInput
                question={currentQuestion}
                value={getSectionValue(sectionData, currentQuestion.field, isMultiEntryFlow ? multiEntryCurrent : undefined)}
                onChange={handleInputChange}
              />
              <Button
                onClick={goToNextQuestion}
                disabled={
                  currentQuestion.required && !getSectionValue(sectionData, currentQuestion.field, isMultiEntryFlow ? multiEntryCurrent : undefined)
                }
                size="lg"
                className="h-11 shrink-0 rounded-xl bg-primary shadow-lg shadow-primary/20"
              >
                {isMultiEntryFlow
                  ? multiEntryCurrent + 1 === multiEntryCount
                    ? isLastSection
                      ? 'Finish'
                      : 'Next Section'
                    : `Save Entry ${multiEntryCurrent + 1}`
                  : isLastQuestion && isLastSection
                    ? 'Finish'
                    : 'Next'}
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          )}

          {/* Count question input for initial selection */}
          {currentQuestion && currentQuestion.field === 'count' && !isMultiEntryFlow && (
            <div className="flex flex-col gap-3 w-full">
              {currentQuestion.options && (
                <div className="flex flex-wrap gap-2">
                  {currentQuestion.options.map((opt) => {
                    const numVal = opt.replace(/\+$/, '');
                    return (
                      <Button
                        key={opt}
                        type="button"
                        variant="outline"
                        className="rounded-xl px-4 py-2 text-sm font-medium hover:bg-primary hover:text-primary-foreground"
                        onClick={() => {
                          const count = parseInt(numVal, 10);
                          if (Number.isFinite(count) && count > 0) {
                            setSectionData(currentSection || '', { ...sectionData, count: String(count) });
                            startMultiEntry(count);
                            updateQuestionnaire({ currentQuestionIndex: questionnaire.currentQuestionIndex + 1 });
                          }
                        }}
                      >
                        {opt}
                      </Button>
                    );
                  })}
                </div>
              )}
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  min="1"
                  placeholder="Or enter number (e.g. 1, 2, 3)"
                  value={getSectionValue(sectionData, 'count')}
                  onChange={(e) => {
                    setSectionData(currentSection || '', { ...sectionData, count: e.target.value });
                    buildLiveResume();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      const val = getSectionValue(sectionData, 'count');
                      const count = parseInt(val, 10);
                      if (Number.isFinite(count) && count > 0) {
                        startMultiEntry(count);
                        updateQuestionnaire({ currentQuestionIndex: questionnaire.currentQuestionIndex + 1 });
                      }
                    }
                  }}
                  className="rounded-xl flex-1"
                />
                <Button
                  type="button"
                  onClick={() => {
                    const val = getSectionValue(sectionData, 'count');
                    const count = parseInt(val, 10);
                    if (Number.isFinite(count) && count > 0) {
                      startMultiEntry(count);
                      updateQuestionnaire({ currentQuestionIndex: questionnaire.currentQuestionIndex + 1 });
                    }
                  }}
                  disabled={
                    !getSectionValue(sectionData, 'count') ||
                    parseInt(getSectionValue(sectionData, 'count'), 10) < 1 ||
                    isNaN(parseInt(getSectionValue(sectionData, 'count'), 10))
                  }
                  size="lg"
                  className="h-11 shrink-0 rounded-xl bg-primary shadow-lg shadow-primary/20"
                >
                  Start
                </Button>
              </div>
            </div>
          )}

          {/* Progress bar */}
          <div className="mt-3 h-1 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-300 ease-out"
              style={{ width: `${overallProgress}%` }}
            />
          </div>
        </div>
      </div>
    </Card>
  );
}

// MultiEntryForm renders the entry detail fields for experience/education/etc.
function MultiEntryForm() {
  const {
    questionnaire,
    setSectionData,
    updateQuestionnaire,
    buildLiveResume,
  } = useResumeStore();

  const currentSection = SECTION_ORDER[questionnaire.currentSectionIndex];
  const sectionQuestions = currentSection ? getQuestionsForSection(currentSection) : [];
  const currentQuestion = sectionQuestions[questionnaire.currentQuestionIndex];

  const multiEntryCount = questionnaire.multiEntryCounters[currentSection || ''] || 0;
  const multiEntryCurrent = questionnaire.multiEntryCurrent[currentSection || ''] || 0;
  const sectionData = (questionnaire.sectionData[currentSection || ''] || {}) as SectionStore;

  const entryFields = sectionQuestions.filter((q) => q.field !== 'count');

  return (
    <div className="space-y-4 px-3 sm:px-4 animate-chat-in">
      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
        <span className="font-medium">Entry {multiEntryCurrent + 1} of {multiEntryCount}</span>
        <span className="flex-1 h-[1px] bg-border" />
      </div>
      {entryFields.map((q) => (
        <div key={q.id} className="space-y-1">
          <label className="text-sm font-medium text-foreground block">
            {q.question}
          </label>
          <FieldInput
            question={q}
            value={getSectionValue(sectionData, q.field, multiEntryCurrent)}
            onChange={(fieldId, val) => {
              const entryKey = `entry_${multiEntryCurrent}`;
              const existing = sectionData[entryKey];
              const entryData: EntryData =
                existing && typeof existing === 'object' ? { ...existing } : {};
              entryData[fieldId] = val;
              setSectionData(currentSection || '', { ...sectionData, [entryKey]: entryData });
              buildLiveResume();
            }}
          />
        </div>
      ))}
    </div>
  );
}