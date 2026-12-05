'use client';

import * as React from 'react';
import { Menu, Download, RefreshCw, Bot, FileText, CheckCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ChatInterface } from './ChatInterface';
import { ResumePreview } from './ResumePreview';
import { Questionnaire } from './Questionnaire';
import { useResumeStore } from '@/lib/store';
import { SECTION_ORDER } from '@/lib/questions';
import { cn } from '@/lib/utils';
import { downloadResumePDF } from '@/lib/pdf';

export function ResumeBuilder() {
  const { resume, questionnaire, reset } = useResumeStore();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
  const [showPreview, setShowPreview] = React.useState(true);
  const [viewMode, setViewMode] = React.useState<'questionnaire' | 'chat' | 'preview'>('questionnaire');
  const [isDownloading, setIsDownloading] = React.useState(false);

  const hasContent = React.useMemo(() => {
    return (
      resume.personalInfo.fullName ||
      resume.summary ||
      resume.experience.length > 0 ||
      resume.education.length > 0 ||
      resume.skills.length > 0 ||
      resume.projects.length > 0 ||
      resume.certifications.length > 0 ||
      resume.languages.length > 0
    );
  }, [resume]);

  const isQuestionnaireComplete = questionnaire.isCompleted;

  const handleReset = () => {
    if (confirm('Are you sure you want to start over? This will clear all your resume data.')) {
      reset();
      setViewMode('questionnaire');
    }
  };

  const handleDownload = async () => {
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

  return (
    <div className="relative flex h-dvh flex-col overflow-hidden bg-background font-sans antialiased">
      {/* Ambient background */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="gradient-orb absolute -left-32 -top-40 h-96 w-96 bg-indigo-400/20" />
        <div className="gradient-orb absolute -right-32 top-1/3 h-[28rem] w-[28rem] bg-fuchsia-400/15" />
        <div className="gradient-orb absolute -bottom-24 left-1/3 h-80 w-80 bg-sky-400/15" />
      </div>

      {/* Header */}
      <header className="z-40 w-full shrink-0 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4">
          <div className="flex h-16 items-center justify-between">
            {/* Logo/Title */}
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setIsMobileMenuOpen(true)}>
                <Menu className="h-5 w-5" />
              </Button>
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shadow-lg shadow-primary/20">
                  <FileText className="h-5 w-5 text-white" />
                </div>
                <span className="font-bold text-xl text-foreground hidden sm:block bg-clip-text text-transparent bg-gradient-to-r from-primary to-primary/70">
                  ResumeBuilder AI
                </span>
              </div>
            </div>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleDownload()}
              >
                <span className="gap-1 flex items-center">
                  <Download className="h-4 w-4" />
                  Download PDF
                </span>
              </Button>
              <div className="flex items-center gap-2 px-3 py-1.5 border border-input rounded-md bg-transparent">
                <span className="text-sm text-muted-foreground">Color</span>
                <input
                  type="color"
                  value={resume.accentColor || '#4f46e5'}
                  onChange={(e) => useResumeStore.getState().updateResume({ accentColor: e.target.value })}
                  className="h-5 w-5 rounded-full border-0 bg-transparent p-0 cursor-pointer [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded-full [&::-webkit-color-swatch]:border-0"
                />
              </div>
              {hasContent && (
                <Button variant="outline" size="sm" onClick={handleReset}>
                  <RefreshCw className="h-4 w-4 mr-1" />
                  Start Over
                </Button>
              )}
            </nav>

            {/* Mobile Menu Button */}
            <div className="md:hidden flex items-center gap-2">
              {hasContent && (
                <Button variant="outline" size="sm" onClick={handleReset} className="hidden sm:flex">
                  <RefreshCw className="h-4 w-4 mr-1" />
                  Reset
                </Button>
              )}
            </div>
          </div>

          {/* Mobile Menu */}
          {isMobileMenuOpen && (
            <div className="md:hidden py-4 border-t border-border">
              <div className="flex flex-col gap-2">
                {!isQuestionnaireComplete && (
                  <Button
                    variant={viewMode === 'questionnaire' ? 'default' : 'outline'}
                    className="justify-start"
                    onClick={() => { setViewMode('questionnaire'); setIsMobileMenuOpen(false); }}
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    Questionnaire
                  </Button>
                )}
                {isQuestionnaireComplete && (
                  <Button
                    variant={viewMode === 'chat' ? 'default' : 'outline'}
                    className="justify-start"
                    onClick={() => { setViewMode('chat'); setIsMobileMenuOpen(false); }}
                  >
                    <Bot className="h-4 w-4 mr-2" />
                    Chat with AI
                  </Button>
                )}
                <Button
                  variant={showPreview ? 'default' : 'outline'}
                  className="justify-start"
                  onClick={() => { setShowPreview(!showPreview); setIsMobileMenuOpen(false); }}
                >
                  {showPreview ? <Download className="h-4 w-4 mr-2" /> : <FileText className="h-4 w-4 mr-2" />}
                  {showPreview ? 'Resume Preview' : 'Edit Mode'}
                </Button>
                {hasContent && (
                  <Button variant="destructive" className="justify-start" onClick={() => { handleReset(); setIsMobileMenuOpen(false); }}>
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Start Over
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {/* Progress Indicator for Questionnaire - Removed */}

        {/* Completion Banner (compact) */}
        {isQuestionnaireComplete && hasContent && showPreview && (
          <div className="shrink-0 px-2 pt-3 sm:px-3 lg:px-4">
            <Card className="mx-auto max-w-[1800px] border-none bg-gradient-to-r from-primary to-primary/60 text-primary-foreground shadow-lg">
              <CardContent className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
                <div className="flex items-center gap-2.5">
                  <CheckCircle className="h-5 w-5 shrink-0" />
                  <p className="text-sm font-medium">
                    Resume created successfully — chat with AI to refine it, or download as PDF.
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" className="bg-white/20 hover:bg-white/30 text-white" onClick={() => setViewMode('chat')}>
                    <Bot className="h-4 w-4 mr-1" />
                    Chat to Update
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="bg-white/20 hover:bg-white/30 text-white"
                    onClick={handleDownload}
                    disabled={isDownloading}
                  >
                    {isDownloading ? (
                      <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="mr-1 h-4 w-4" />
                    )}
                    {isDownloading ? 'Preparing…' : 'Download PDF'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Content */}
        <div className="mx-auto flex min-h-0 w-full max-w-[1800px] flex-1 px-2 py-3 sm:px-3 lg:px-4">
          {/* Desktop side-by-side layout */}
          <div
            className={cn(
              'hidden h-full min-h-0 w-full gap-6 lg:grid',
              showPreview ? 'lg:grid-cols-2' : 'lg:grid-cols-1'
            )}
          >
            <div className="h-full min-h-0 overflow-hidden">
              {!isQuestionnaireComplete ? <Questionnaire /> : <ChatInterface />}
            </div>
            {showPreview && (
              <div className="h-full min-h-0 overflow-hidden">
                <ResumePreview />
              </div>
            )}
          </div>

          {/* Mobile single view: questionnaire/chat or preview, toggled below */}
          <div className="flex h-full min-h-0 w-full flex-col gap-2 lg:hidden">
            <Button
              variant="outline"
              className="w-full shrink-0 justify-center gap-2 rounded-full"
              onClick={() => setShowPreview(!showPreview)}
            >
              {showPreview ? (
                <>
                  <FileText className="h-4 w-4" />
                  Edit Questionnaire
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  View Resume Preview
                </>
              )}
            </Button>
            <div className="min-h-0 flex-1 overflow-hidden">
              {showPreview ? (
                <ResumePreview />
              ) : !isQuestionnaireComplete ? (
                <Questionnaire />
              ) : (
                <ChatInterface />
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="z-10 w-full shrink-0 border-t border-border bg-background/50">
        <div className="mx-auto w-full max-w-[1800px] px-2 py-2.5 sm:px-3 lg:px-4">
          <p className="text-center text-sm text-muted-foreground">
            Built by{' '}
            <a
              href="https://github.com/akshay-092"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-foreground underline decoration-primary/40 underline-offset-4 transition-colors hover:text-primary"
            >
              Akshay Makwana
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
