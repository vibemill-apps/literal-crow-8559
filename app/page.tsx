"use client";

import React, { useState, useEffect, useRef, useCallback } from 'react';
import ChatBubble from '@/lib/components/ChatBubble';
import TypingIndicator from '@/lib/components/TypingIndicator';
import SuggestedPrompts from '@/lib/components/SuggestedPrompts';
import { systemPrompt, starterMessages, suggestedPrompts } from '@/lib/data';
import { scrollToBottom } from '@/lib/utils';

export default function Home() {
  const [messages, setMessages] = useState(starterMessages);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [puterReady, setPuterReady] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Load Puter.js
  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://js.puter.com/v2/';
    script.onload = () => setPuterReady(true);
    script.onerror = () => setPuterReady(false);
    document.body.appendChild(script);
    return () => {
      document.body.removeChild(script);
    };
  }, []);

  // Auto-scroll to bottom
  useEffect(() => {
    scrollToBottom(messagesEndRef.current);
  }, [messages, isLoading]);

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || isLoading) return;
    const userMessage = text.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    try {
      if (!puterReady) {
        throw new Error('Puter not ready');
      }
      // Build conversation history for context
      const history = messages.map(m => ({
        role: m.role as 'user' | 'assistant',
        content: m.content
      }));
      // Add system prompt as first message
      const fullPrompt = [
        { role: 'system', content: systemPrompt },
        ...history,
        { role: 'user', content: userMessage }
      ];

      // Use Puter.js AI chat
      const response = await (window as any).puter.ai.chat(
        fullPrompt.map(m => `${m.role}: ${m.content}`).join('\n')
      );
      const reply = response?.message?.content || response?.toString();
      if (!reply) throw new Error('Empty response');

      setMessages(prev => [...prev, { role: 'assistant', content: reply }]);
    } catch (err) {
      console.error('AI error:', err);
      setMessages(prev => [
        ...prev,
        { role: 'assistant', content: "Sorry, something went wrong. Try again." }
      ]);
    } finally {
      setIsLoading(false);
    }
  }, [messages, isLoading, puterReady]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleSuggested = (prompt: string) => {
    sendMessage(prompt);
  };

  const clearChat = () => {
    setMessages(starterMessages);
    setIsLoading(false);
  };

  return (
    <div className="flex flex-col h-screen bg-white">
      {/* Header */}
      <header className="flex items-center justify-between px-5 py-3 border-b border-gray-200 bg-white shadow-sm">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-full bg-indigo-600 flex items-center justify-center text-white font-bold text-lg">
            S
          </div>
          <div>
            <h1 className="text-lg font-semibold text-gray-900">Socratic Study Buddy</h1>
            <p className="text-xs text-gray-500">Your patient tutor that asks the right questions</p>
          </div>
        </div>
        <button
          onClick={clearChat}
          className="text-sm text-gray-400 hover:text-gray-600 transition-colors"
          title="Clear chat"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
        </button>
      </header>

      {/* Suggested prompts (above messages) */}
      {messages.length === 1 && !isLoading && (
        <SuggestedPrompts prompts={suggestedPrompts} onSelect={handleSuggested} />
      )}

      {/* Message list */}
      <div className="flex-1 overflow-y-auto px-4 py-2">
        {messages.map((msg, i) => (
          <ChatBubble key={i} role={msg.role as 'user' | 'assistant'} content={msg.content} />
        ))}
        {isLoading && <TypingIndicator />}
        <div ref={messagesEndRef} />
      </div>

      {/* Input bar */}
      <form onSubmit={handleSend} className="border-t border-gray-200 px-4 py-3 bg-white">
        <div className="flex items-center space-x-2">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Paste your notes or ask a question..."
            className="flex-1 border border-gray-300 rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 text-white rounded-full p-2 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
            </svg>
          </button>
        </div>
      </form>
    </div>
  );
}
