'use client';

import * as React from 'react';
import { Send, Loader2, User, Copy, FileText, Bot as BotIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Card, CardContent } from '@/components/ui/card';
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
  const [showSuggestions, setShowSuggestions] = React.useState(true);
  const messagesEndRef = React.useRef<HTMLDivElement>(null);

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

  const quickActions = [
    {
      label: 'Update Personal Info',
      message: 'I want to update my personal information like name, email, or phone',
      icon: '👤',
    },
    {
      label: 'Add Work Experience',
      message: 'I want to add a new work experience entry',
      icon: '💼',
    },
    {
      label: 'Add Education',
      message: 'I want to add education details',
      icon: '🎓',
    },
    {
      label: 'Add Skills',
      message: 'I want to add or update my skills',
      icon: '🛠️',
    },
    {
      label: 'Add Projects',
      message: 'I want to add a project to my resume',
      icon: '🚀',
    },
    {
      label: 'Download PDF',
      message: 'How can I download my resume as PDF?',
      icon: '📄',
    },
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  React.useEffect(() => {
    scrollToBottom();
  }, [chatHistory]);

  const handleSendMessage = async (message?: string) => {
    const text = message || inputValue.trim();
    if (!text || isLoading) return;

    setInputValue('');
    setShowSuggestions(false);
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
    <Card className="flex flex-col h-full bg-background border-border">
      <CardContent className="flex flex-col h-full p-0">
        {/* Chat Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-card">
          <div className="flex items-center gap-3">
            <Avatar className="h-9 w-9 bg-primary/10">
              <AvatarFallback className="text-primary">
                <BotIcon className="h-5 w-5" />
              </AvatarFallback>
            </Avatar>
            <div>
              <h3 className="font-semibold text-foreground">AI Resume Builder</h3>
              <p className="text-xs text-muted-foreground">
                {isQuestionnaireComplete ? 'Resume created • Chat to update' : `${chatHistory.length} messages`}
              </p>
            </div>
          </div>
          {isQuestionnaireComplete && (
            <Button variant="ghost" size="icon" onClick={() => setShowSuggestions(!showSuggestions)}>
              <FileText className="h-4 w-4" />
            </Button>
          )}
        </div>

        {/* Chat Messages */}
        <ScrollArea className="flex-1 overflow-hidden">
          <div className="mx-auto w-full max-w-4xl space-y-4 px-3 py-4">
            {chatHistory.length === 0 && (
              <div className="flex flex-col items-center justify-center h-[300px] text-center text-muted-foreground">
                <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                  <BotIcon className="h-8 w-8 text-primary" />
                </div>
                <h4 className="text-lg font-medium mb-2">
                  {isQuestionnaireComplete ? 'Resume Ready!' : 'Welcome to AI Resume Builder!'}
                </h4>
                <p className="max-w-xs mb-6 text-muted-foreground">
                  {getWelcomeMessage()}
                </p>
                {showSuggestions && (
                  <div className="flex flex-wrap gap-2 justify-center max-w-xs">
                    {quickActions.map((action, index) => (
                      <Button
                        key={index}
                        variant="outline"
                        size="sm"
                        className="text-xs h-auto px-3 py-1.5 flex items-center gap-1.5"
                        onClick={() => handleSendMessage(action.message)}
                      >
                        <span className="text-lg">{action.icon}</span>
                        {action.label}
                      </Button>
                    ))}
                  </div>
                )}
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
                <Avatar className="h-8 w-8 shrink-0">
                  <AvatarFallback
                    className={cn(
                      'text-xs',
                      message.role === 'user'
                        ? 'bg-primary/10 text-primary'
                        : 'bg-muted text-muted-foreground'
                    )}
                  >
                    {message.role === 'user' ? (
                      <User className="h-4 w-4" />
                    ) : (
                      <BotIcon className="h-4 w-4" />
                    )}
                  </AvatarFallback>
                </Avatar>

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
                    {message.role === 'assistant' && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => navigator.clipboard.writeText(message.content)}
                        aria-label="Copy message"
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex gap-3">
                <Avatar className="h-8 w-8 shrink-0">
                  <AvatarFallback className="bg-muted text-muted-foreground">
                    <BotIcon className="h-4 w-4" />
                  </AvatarFallback>
                </Avatar>
                <div className="bg-muted rounded-2xl rounded-bl-none px-4 py-2 flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  <span className="text-sm text-muted-foreground">AI is typing...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        {/* Input Area */}
        <div className="border-t border-border bg-card p-3 sm:p-4">
          <div className="mx-auto w-full max-w-4xl">
            {showSuggestions && chatHistory.length > 0 && chatHistory.length < 8 && (
              <div className="mb-3 flex flex-wrap gap-2">
                {quickActions.map((action, index) => (
                  <Button
                    key={index}
                    variant="outline"
                    size="sm"
                    className="text-xs h-auto px-3 py-1.5 flex items-center gap-1.5"
                    onClick={() => handleSendMessage(action.message)}
                  >
                    <span className="text-lg">{action.icon}</span>
                    {action.label}
                  </Button>
                ))}
              </div>
            )}

            <div className="flex items-end gap-2">
              <Textarea
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type your message here... (Press Enter to send, Shift+Enter for new line)"
                className="flex-1 min-h-[44px] max-h-[120px] resize-none"
                disabled={isLoading}
                rows={1}
              />
              <Button
                onClick={() => handleSendMessage()}
                disabled={!inputValue.trim() || isLoading}
                size="lg"
                className="h-11 shrink-0"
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
      </CardContent>
    </Card>
  );
}
