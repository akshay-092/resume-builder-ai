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
    <div className="relative flex min-h-screen flex-col bg-background font-sans antialiased">
      {/* Ambient background */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="gradient-orb absolute -left-32 -top-40 h-96 w-96 bg-indigo-400/20" />
        <div className="gradient-orb absolute -right-32 top-1/3 h-[28rem] w-[28rem] bg-fuchsia-400/15" />
        <div className="gradient-orb absolute -bottom-24 left-1/3 h-80 w-80 bg-sky-400/15" />
      </div>
      {/* Header */}
      <header className="sticky top-0 z-40 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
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
              {!isQuestionnaireComplete && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setViewMode('questionnaire')}
                  className={cn(viewMode === 'questionnaire' && 'bg-accent text-accent-foreground')}
                >
                  <span className="gap-1 flex items-center">
                    <FileText className="h-4 w-4" />
                    Questionnaire
                  </span>
                </Button>
              )}
              {isQuestionnaireComplete && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setViewMode('chat')}
                  className={cn(viewMode === 'chat' && 'bg-accent text-accent-foreground')}
                >
                  <span className="gap-1 flex items-center">
                    <Bot className="h-4 w-4" />
                    Chat with AI
                  </span>
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowPreview(!showPreview)}
                className={cn(showPreview && 'bg-accent text-accent-foreground')}
              >
                <span className="gap-1 flex items-center">
                  {showPreview ? <Download className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
                  {showPreview ? 'Preview' : 'Edit'}
                </span>
              </Button>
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

      {/* Progress Indicator for Questionnaire */}
      {!isQuestionnaireComplete && (
        <div className="container mx-auto px-4 py-2">
          <div className="flex items-center gap-2 px-2">
            {SECTION_ORDER.map((section, idx) => {
              const isCompleted = questionnaire.completedSections.includes(section);
              const isCurrent = questionnaire.currentSectionIndex === idx;
              return (
                <div key={section} className="flex items-center gap-1">
                  <div
                    className={cn(
                      'w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium transition-all',
                      isCompleted
                        ? 'bg-green-100 text-green-700 border border-green-200'
                        : isCurrent
                          ? 'bg-primary text-white border border-primary'
                          : 'bg-muted text-muted-foreground border border-border'
                    )}
                  >
                    {isCompleted ? <CheckCircle className="h-4 w-4" /> : idx + 1}
                  </div>
                  {idx < SECTION_ORDER.length - 1 && (
                    <div
                      className={cn(
                        'h-1 flex-1',
                        isCompleted ? 'bg-green-200' : 'bg-border'
                      )}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="w-full flex-1">
        <div className="mx-auto grid w-full max-w-[1800px] grid-cols-1 gap-4 px-2 py-4 sm:px-3 lg:grid-cols-12 lg:px-4">
          {/* Left Panel - Questionnaire or Chat */}
          <div
            className={cn(
              'min-h-[70vh] transition-all duration-300 lg:min-h-0 lg:h-[calc(100vh-11rem)]',
              showPreview ? 'lg:col-span-5' : 'lg:col-span-12'
            )}
          >
            {!isQuestionnaireComplete ? <Questionnaire /> : <ChatInterface />}
          </div>

          {/* Preview Panel - Right side on desktop */}
          {showPreview && (
            <div className="hidden min-h-0 transition-all duration-300 lg:col-span-7 lg:block lg:h-[calc(100vh-11rem)]">
              <ResumePreview />
            </div>
          )}

          {/* Mobile Preview Toggle */}
          <div className="lg:hidden">
            <Button
              variant="outline"
              className="w-full justify-center gap-2 rounded-full"
              onClick={() => setShowPreview(!showPreview)}
            >
              {showPreview ? (
                <>
                  <FileText className="h-4 w-4" />
                  Hide Preview
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  View Resume Preview
                </>
              )}
            </Button>
          </div>

          {/* Mobile Preview */}
          {showPreview && (
            <div className="h-[85vh] min-h-0 lg:hidden">
              <ResumePreview />
            </div>
          )}
        </div>
      </main>

      {/* Completion Banner */}
      {isQuestionnaireComplete && hasContent && showPreview && (
        <div className="container mx-auto px-4 py-4">
          <Card className="bg-gradient-to-r from-primary to-primary/60 border-none text-primary-foreground shadow-xl">
            <CardContent className="p-6 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <CheckCircle className="h-6 w-6" />
                <div>
                  <h3 className="font-semibold">Resume Created Successfully!</h3>
                  <p className="text-sm opacity-90">
                    Your resume has been built from the questionnaire. You can now chat with AI to make updates, or download it as PDF.
                  </p>
                </div>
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

      {/* Footer */}
      <footer className="border-t border-border bg-background/50 mt-auto">
        <div className="mx-auto w-full max-w-[1800px] px-2 py-4 sm:px-3 lg:px-4">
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
