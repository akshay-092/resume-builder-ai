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
  onChange: (value: string) => void;
}

function FieldInput({ question, value, onChange }: FieldInputProps) {
  if (question.type === 'textarea') {
    return (
      <Textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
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
        onChange={(e) => onChange(e.target.value)}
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
            onChange={() => onChange('true')}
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
            onChange={() => onChange('false')}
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
      onChange={(e) => onChange(e.target.value)}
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
  const isQuestionnaireComplete = questionnaire.isCompleted;

  if (isQuestionnaireComplete || !currentSection || !currentQuestion) {
    return null;
  }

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
      <div className="shrink-0 border-b border-border bg-card/70 px-5 py-4 backdrop-blur">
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
          <div className="text-right">
            <div className="text-lg font-bold leading-none text-primary">{overallProgress}%</div>
            <p className="mt-1 text-[10px] uppercase tracking-wider text-muted-foreground">Complete</p>
          </div>
        </div>
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
          <div
            className="h-full rounded-full bg-gradient-to-r from-primary to-primary/60 transition-all duration-500"
            style={{ width: `${overallProgress}%` }}
          />
        </div>
      </div>

      {/* Conversation */}
      <div ref={scrollRef} className="custom-scrollbar min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-5">
        <div className="mx-auto max-w-2xl space-y-4">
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
            const answer = formatAnswer(q, raw);
            return (
              <div key={q.id} className="space-y-3">
                <div className="flex items-start gap-3 animate-chat-in">
                  <AssistantAvatar />
                  <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-muted px-4 py-3 text-sm text-foreground">
                    {q.question}
                  </div>
                </div>
                {answer && (
                  <div className="flex flex-row-reverse items-start gap-3 animate-chat-in">
                    <UserAvatar />
                    <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-tr-sm bg-primary px-4 py-3 text-sm text-primary-foreground shadow-md shadow-primary/20">
                      {answer}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {isMultiEntryFlow ? (
            <MultiEntryForm
              sectionQuestions={sectionQuestions}
              sectionData={sectionData}
              multiEntryCurrent={multiEntryCurrent}
              multiEntryCount={multiEntryCount}
              onChange={handleInputChange}
            />
          ) : (
            <ActiveQuestion
              question={currentQuestion}
              sectionData={sectionData}
              isMultiEntry={isMultiEntry}
              onSubmit={goToNextQuestion}
              onChange={handleInputChange}
              onStartMultiEntry={startMultiEntry}
            />
          )}
        </div>
      </div>

      {/* Composer footer */}
      <div className="shrink-0 border-t border-border bg-background/90 p-4 shadow-[0_-4px_20px_-12px_rgba(0,0,0,0.15)] backdrop-blur-md sm:p-5">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {!isMultiEntryFlow && questionnaire.currentQuestionIndex > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={goToPreviousQuestion}
                className="gap-1.5 text-muted-foreground hover:text-foreground"
              >
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>
            )}
            {!isMultiEntryFlow && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  if (window.confirm('Start over? All progress will be lost.')) {
                    useResumeStore.getState().reset();
                  }
                }}
                className="gap-1.5 text-xs text-muted-foreground hover:text-destructive"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Start Over
              </Button>
            )}
          </div>

          {isMultiEntryFlow ? (
            <Button
              onClick={addMultiEntryItem}
              disabled={!canSaveEntry}
              className="gap-2 rounded-full px-6 shadow-lg shadow-primary/25"
            >
              {multiEntryCurrent < multiEntryCount - 1 ? 'Save & Next' : 'Finish Section'}
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : isLastQuestion ? (
            <Button
              onClick={isLastSection ? finishQuestionnaire : goToNextQuestion}
              className="gap-2 rounded-full bg-gradient-to-r from-primary to-primary/60 px-6 shadow-lg shadow-primary/25 hover:from-primary hover:to-primary/80"
            >
              {isLastSection ? 'Finish & Build Resume' : 'Next Section'}
              <ChevronRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              onClick={goToNextQuestion}
              disabled={
                (currentQuestion.required &&
                  !getSectionValue(sectionData, currentQuestion.field)) ||
                (currentQuestion.type === 'number' &&
                  !!currentQuestion.options &&
                  isMultiEntry &&
                  !getSectionValue(sectionData, currentQuestion.field))
              }
              className="gap-2 rounded-full bg-gradient-to-r from-primary to-primary/60 px-6 shadow-lg shadow-primary/25 hover:from-primary hover:to-primary/80 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Send <Send className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}

interface ActiveQuestionProps {
  question: Question;
  sectionData: SectionStore;
  isMultiEntry: boolean;
  onSubmit: () => void;
  onChange: (fieldId: string, value: string) => void;
  onStartMultiEntry: (count: number) => void;
}

function ActiveQuestion({
  question,
  sectionData,
  isMultiEntry,
  onSubmit,
  onChange,
  onStartMultiEntry,
}: ActiveQuestionProps) {
  const value = getSectionValue(sectionData, question.field);
  const isCountQuestion = question.type === 'number' && question.options && isMultiEntry;

  return (
    <div className="space-y-3">
      <div className="flex items-start gap-3 animate-chat-in">
        <AssistantAvatar />
        <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-muted px-4 py-3 text-sm text-foreground">
          <p className="font-medium leading-relaxed">
            {question.question}
            {question.required && <span className="ml-1 text-destructive">*</span>}
          </p>
          {question.example && (
            <p className="mt-2 flex items-start gap-1.5 text-xs text-muted-foreground">
              <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-primary" />
              <span>Example: {question.example}</span>
            </p>
          )}
        </div>
      </div>

      <div
        className="ml-12 animate-fade-in"
        onKeyDown={(e) => {
          if (
            e.key === 'Enter' &&
            !e.shiftKey &&
            question.type !== 'textarea' &&
            !isCountQuestion
          ) {
            e.preventDefault();
            onSubmit();
          }
        }}
      >
        <div className="rounded-2xl border border-border bg-card p-2 shadow-sm transition-shadow focus-within:border-primary/40 focus-within:shadow-md">
          {isCountQuestion ? (
            <div className="flex flex-wrap gap-2 p-2">
              {question.options!.map((opt) => (
                <Button
                  key={opt}
                  variant={value === opt ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => {
                    onChange(question.field, opt);
                    onStartMultiEntry(parseInt(opt));
                  }}
                  className={cn(
                    'gap-2 rounded-full whitespace-nowrap',
                    value === opt && 'shadow-md shadow-primary/25'
                  )}
                >
                  {opt} {parseInt(opt) > 1 ? 'entries' : 'entry'}
                </Button>
              ))}
            </div>
          ) : (
            <div className="p-1">
              <FieldInput question={question} value={value} onChange={(v) => onChange(question.field, v)} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface MultiEntryFormProps {
  sectionQuestions: Question[];
  sectionData: SectionStore;
  multiEntryCurrent: number;
  multiEntryCount: number;
  onChange: (fieldId: string, value: string) => void;
}

function MultiEntryForm({
  sectionQuestions,
  sectionData,
  multiEntryCurrent,
  multiEntryCount,
  onChange,
}: MultiEntryFormProps) {
  return (
    <div className="ml-12 animate-fade-in">
      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm font-semibold text-foreground">Entry details</p>
          <div className="flex gap-1">
            {Array.from({ length: multiEntryCount }).map((_, i) => (
              <span
                key={i}
                className={cn(
                  'h-1.5 rounded-full transition-all',
                  i === multiEntryCurrent ? 'w-5 bg-primary' : 'w-1.5 bg-border',
                  i < multiEntryCurrent && 'bg-primary/40'
                )}
              />
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {sectionQuestions.map((q) => {
            if (q.field === 'count') return null;
            const val = getSectionValue(sectionData, q.field, multiEntryCurrent);
            return (
              <div key={q.id} className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-foreground">
                  {q.question.replace(/\?$/, '')}
                  {q.required && <span className="ml-1 text-destructive">*</span>}
                </label>
                <FieldInput question={q} value={val} onChange={(v) => onChange(q.field, v)} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
