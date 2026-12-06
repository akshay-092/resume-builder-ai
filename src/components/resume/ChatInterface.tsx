'use client';

import * as React from 'react';
import { Send, Loader2, User, Bot as BotIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useResumeStore } from '@/lib/store';
import { ChatMessage } from '@/types/resume';
import { cn } from '@/lib/utils';

function formatMessageTime(timestamp: Date | string): string {
  const date = timestamp instanceof Date ? timestamp : new Date(timestamp);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function ChatInterface() {
  const {
    chatHistory,
    resume,
    isLoading,
    addChatMessage,
    setLoading,
    setError,
    questionnaire,
  } = useResumeStore();

  const [inputValue, setInputValue] = React.useState('');
  const messagesEndRef = React.useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory]);

  const isQuestionnaireComplete = questionnaire.isCompleted;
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

  if (!mounted) {
    return (
      <div className="flex flex-col h-full bg-background">
        <div className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-border bg-background/80 backdrop-blur">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center">
              <BotIcon className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">AI Resume Builder</h3>
              <p className="text-xs text-muted-foreground">Loading...</p>
            </div>
          </div>
        </div>
        <div className="flex-1 overflow-hidden min-h-0 flex items-center justify-center">
          <div className="h-8 w-8 animate-spin border-2 border-primary border-t-transparent rounded-full" />
        </div>
        <div className="shrink-0 border-t border-border bg-background/90 p-3 sm:p-4 backdrop-blur-md">
          <div className="mx-auto w-full max-w-4xl">
            <div className="flex items-end gap-2">
              <div className="flex-1 h-11 bg-muted rounded-xl" />
              <div className="h-11 w-11 bg-muted rounded-xl shrink-0" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  const handleSendMessage = async (message?: string) => {
    const text = message || inputValue.trim();
    if (!text || isLoading) return;

    setInputValue('');
    setLoading(true);
    setError(null);

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: text,
      timestamp: new Date(),
    };

    addChatMessage(userMessage);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          resume,
          chatHistory,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to get AI response');
      }

      const data = await response.json();

      const aiMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: data.response,
        timestamp: new Date(),
      };

      addChatMessage(aiMessage);

      if (data.updatedResume) {
        const store = useResumeStore.getState();
        store.setResume({
          ...data.updatedResume,
          accentColor: data.updatedResume.accentColor || store.resume.accentColor,
        });
      }
    } catch (error) {
      console.error('Chat error:', error);
      setError('Failed to send message. Please try again.');

      const errorMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: "I'm sorry, I encountered an error. Please try again.",
        timestamp: new Date(),
      };
      addChatMessage(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const getWelcomeMessage = () => {
    if (isQuestionnaireComplete && hasContent) {
      return `Great! Your resume has been created from the questionnaire. I can help you update any section. What would you like to change or add?`;
    }
    return 'Welcome to your AI Resume Builder! Just chat with me naturally and I\'ll help you build and refine your professional resume.';
  };

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Chat Header */}
      <div className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-border bg-background/80 backdrop-blur">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center">
            <BotIcon className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">AI Resume Builder</h3>
            <p className="text-xs text-muted-foreground">
              {isQuestionnaireComplete ? 'Resume created • Chat to update' : 'Start a conversation'}
            </p>
          </div>
        </div>
      </div>

      {/* Chat Messages */}
      <ScrollArea className="flex-1 overflow-hidden min-h-0">
        <div className="mx-auto w-full max-w-4xl space-y-4 px-3 py-4">
          {chatHistory.length === 0 && (
            <div className="flex flex-col items-center justify-center min-h-[300px] text-center text-muted-foreground">
              <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <BotIcon className="h-8 w-8 text-primary" />
              </div>
              <h4 className="text-lg font-medium mb-2">
                {isQuestionnaireComplete ? 'Resume Ready!' : 'Welcome to AI Resume Builder!'}
              </h4>
              <p className="max-w-xs text-muted-foreground">
                {getWelcomeMessage()}
              </p>
            </div>
          )}

          {chatHistory.map((message) => (
            <div
              key={message.id}
              className={cn(
                'flex gap-3',
                message.role === 'user' ? 'flex-row-reverse' : ''
              )}
            >
              <div className="h-8 w-8 shrink-0 rounded-full flex items-center justify-center flex-shrink-0"
                style={{
                  backgroundColor: message.role === 'user' ? 'var(--primary)' : 'var(--muted)',
                  color: message.role === 'user' ? 'var(--primary-foreground)' : 'var(--muted-foreground)'
                }}
              >
                {message.role === 'user' ? (
                  <User className="h-4 w-4" />
                ) : (
                  <BotIcon className="h-4 w-4" />
                )}
              </div>

              <div
                className={cn(
                  'max-w-[75%] rounded-2xl px-4 py-2',
                  message.role === 'user'
                    ? 'bg-primary text-primary-foreground rounded-br-none'
                    : 'bg-muted rounded-bl-none'
                )}
              >
                <p className="whitespace-pre-wrap text-sm">{message.content}</p>
                <div className="flex items-center gap-2 mt-1 opacity-60">
                  <span className="text-xs">{formatMessageTime(message.timestamp)}</span>
                </div>
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex gap-3">
              <div className="h-8 w-8 shrink-0 rounded-full flex items-center justify-center flex-shrink-0 bg-muted">
                <BotIcon className="h-4 w-4 text-muted-foreground" />
              </div>
              <div className="bg-muted rounded-2xl rounded-bl-none px-4 py-2 flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                <span className="text-sm text-muted-foreground">AI is typing...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      {/* Input Area - Fixed at bottom */}
      <div className="shrink-0 border-t border-border bg-background/90 p-3 sm:p-4 backdrop-blur-md">
        <div className="mx-auto w-full max-w-4xl">
          <div className="flex items-end gap-2">
            <Textarea
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type your message here... (Press Enter to send, Shift+Enter for new line)"
              className="flex-1 min-h-[44px] max-h-[120px] resize-none bg-background border-border"
              disabled={isLoading}
              rows={1}
            />
            <Button
              onClick={() => handleSendMessage()}
              disabled={!inputValue.trim() || isLoading}
              size="lg"
              className="h-11 shrink-0 rounded-xl bg-primary shadow-lg shadow-primary/20"
            >
              {isLoading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Send className="h-5 w-5" />
              )}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2 text-center">
            Press <kbd className="px-1.5 py-0.5 bg-muted rounded text-[10px]">Enter</kbd> to send,{' '}
            <kbd className="px-1.5 py-0.5 bg-muted rounded text-[10px]">Shift+Enter</kbd> for new line
          </p>
        </div>
      </div>
    </div>
  );
}
