import React, { useState, useEffect, useRef } from 'react';
import { api } from '../services/api';

export default function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState(() => {
    const saved = sessionStorage.getItem('alfaras_chat_history');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        // Fallback
      }
    }
    return [
      {
        role: 'assistant',
        content: 'Greetings. I am the ALFARAS AI Fragrance Advisor. How may I assist your olfactory journey today?'
      }
    ];
  });
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    sessionStorage.setItem('alfaras_chat_history', JSON.stringify(messages));
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const text = inputValue.trim();
    if (!text || isLoading) return;

    if (text.length > 1000) {
      setError('Message exceeds the 1000 character limit.');
      return;
    }

    setError(null);
    const newMessages = [...messages, { role: 'user', content: text }];
    setMessages(newMessages);
    setInputValue('');
    setIsLoading(true);

    try {
      const result = await api.queryChatbot(newMessages);
      if (result.success) {
        setMessages((prev) => [...prev, { role: 'assistant', content: result.response }]);
      } else {
        setError(result.message || 'An error occurred. Please try again.');
      }
    } catch (err) {
      setError(err.message || 'Too many requests. Please try again in a minute.');
    } finally {
      setIsLoading(false);
    }
  };

  const clearChat = () => {
    const defaultMsg = [
      {
        role: 'assistant',
        content: 'Greetings. I am the ALFARAS AI Fragrance Advisor. How may I assist your olfactory journey today?'
      }
    ];
    setMessages(defaultMsg);
    sessionStorage.removeItem('alfaras_chat_history');
    setError(null);
  };

  return (
    <>
      {/* Dynamic Style Sheet for Chatbot */}
      <style>{`
        /* Floating Button Trigger */
        .alfaras-chat-trigger {
          position: fixed;
          bottom: 24px;
          right: 24px;
          width: 56px;
          height: 56px;
          border-radius: 50%;
          background: linear-gradient(135deg, #C9B08A, #A68E65);
          border: 1px solid rgba(244, 231, 207, 0.4);
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
          cursor: pointer;
          z-index: 9999;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.3s cubic-bezier(0.165, 0.84, 0.44, 1);
        }
        .alfaras-chat-trigger:hover {
          transform: translateY(-4px) scale(1.05);
          box-shadow: 0 12px 30px rgba(196, 155, 58, 0.3);
        }
        .alfaras-chat-trigger svg {
          width: 26px;
          height: 26px;
          fill: #080604;
          transition: transform 0.3s ease;
        }
        .alfaras-chat-trigger:hover svg {
          transform: rotate(5deg);
        }

        /* Chat Window Container */
        .alfaras-chat-window {
          position: fixed;
          bottom: 96px;
          right: 24px;
          width: 360px;
          height: 520px;
          border-radius: 16px;
          background: var(--bg-card);
          border: 1px solid var(--text-secondary);
          box-shadow: 0 12px 40px rgba(0, 0, 0, 0.5);
          z-index: 9999;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          font-family: inherit;
          animation: alfaras-chat-fade-in 0.3s cubic-bezier(0.165, 0.84, 0.44, 1);
          color: var(--text-primary);
        }

        @keyframes alfaras-chat-fade-in {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }

        /* Header Styling */
        .alfaras-chat-header {
          padding: 16px;
          background: var(--bg-secondary);
          border-bottom: 1px solid rgba(201, 176, 138, 0.2);
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .alfaras-chat-header-info {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .alfaras-chat-header-info .avatar {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: #C9B08A;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .alfaras-chat-header-info .avatar svg {
          width: 18px;
          height: 18px;
          fill: #080604;
        }
        .alfaras-chat-header-title {
          font-size: 14px;
          font-weight: 600;
          color: var(--text-secondary);
          letter-spacing: 0.05em;
        }
        .alfaras-chat-header-subtitle {
          font-size: 10px;
          color: var(--text-muted);
        }
        .alfaras-chat-header-actions {
          display: flex;
          gap: 8px;
        }
        .alfaras-chat-btn {
          background: none;
          border: none;
          cursor: pointer;
          color: var(--text-muted);
          padding: 4px;
          border-radius: 4px;
          transition: all 0.2s ease;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .alfaras-chat-btn:hover {
          color: var(--text-secondary);
          background: rgba(201, 176, 138, 0.1);
        }

        /* Messages Panel */
        .alfaras-chat-messages {
          flex: 1;
          padding: 16px;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          gap: 12px;
          background: var(--bg-primary);
        }
        .alfaras-chat-msg-row {
          display: flex;
          flex-direction: column;
        }
        .alfaras-chat-msg-row.user {
          align-items: flex-end;
        }
        .alfaras-chat-msg-row.assistant {
          align-items: flex-start;
        }
        .alfaras-chat-bubble {
          max-width: 85%;
          padding: 10px 14px;
          border-radius: 12px;
          font-size: 13px;
          line-height: 1.5;
          word-wrap: break-word;
          white-space: pre-wrap;
        }
        .user .alfaras-chat-bubble {
          background: var(--bg-card);
          color: var(--text-primary);
          border: 1px solid rgba(201, 176, 138, 0.3);
          border-bottom-right-radius: 2px;
        }
        .assistant .alfaras-chat-bubble {
          background: var(--bg-secondary);
          color: var(--text-primary);
          border: 1px solid rgba(201, 176, 138, 0.1);
          border-bottom-left-radius: 2px;
        }

        /* Typing Indicator */
        .alfaras-chat-typing {
          display: flex;
          gap: 4px;
          padding: 8px 12px;
          background: var(--bg-secondary);
          border-radius: 8px;
          width: fit-content;
        }
        .alfaras-chat-typing span {
          width: 6px;
          height: 6px;
          background: var(--text-secondary);
          border-radius: 50%;
          animation: bounce 1.4s infinite ease-in-out both;
        }
        .alfaras-chat-typing span:nth-child(1) { animation-delay: -0.32s; }
        .alfaras-chat-typing span:nth-child(2) { animation-delay: -0.16s; }
        @keyframes bounce {
          0%, 80%, 100% { transform: scale(0); }
          40% { transform: scale(1); }
        }

        /* Error/Notice Panel */
        .alfaras-chat-error {
          padding: 8px 12px;
          margin: 0 16px 8px 16px;
          border-radius: 8px;
          background: rgba(239, 68, 68, 0.1);
          border: 1px solid rgba(239, 68, 68, 0.2);
          color: #ef4444;
          font-size: 11px;
          text-align: center;
        }

        /* Footer Input Form */
        .alfaras-chat-footer {
          padding: 12px 16px;
          background: var(--bg-secondary);
          border-top: 1px solid rgba(201, 176, 138, 0.2);
        }
        .alfaras-chat-input-wrapper {
          display: flex;
          gap: 8px;
          align-items: center;
        }
        .alfaras-chat-input {
          flex: 1;
          background: var(--bg-primary);
          border: 1px solid rgba(201, 176, 138, 0.3);
          border-radius: 24px;
          padding: 8px 16px;
          font-size: 13px;
          color: var(--text-primary);
          outline: none;
          transition: all 0.2s ease;
        }
        .alfaras-chat-input:focus {
          border-color: var(--text-secondary);
          box-shadow: 0 0 8px rgba(201, 176, 138, 0.2);
        }
        .alfaras-chat-input::placeholder {
          color: var(--text-muted);
        }
        .alfaras-chat-send-btn {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          background: #C9B08A;
          border: none;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .alfaras-chat-send-btn:hover:not(:disabled) {
          background: #A68E65;
          transform: scale(1.05);
        }
        .alfaras-chat-send-btn:disabled {
          background: var(--text-muted);
          cursor: not-allowed;
          opacity: 0.6;
        }
        .alfaras-chat-send-btn svg {
          width: 16px;
          height: 16px;
          fill: #080604;
        }

        /* Mobile Responsiveness */
        @media (max-width: 480px) {
          .alfaras-chat-window {
            bottom: 0;
            right: 0;
            width: 100%;
            height: 100%;
            border-radius: 0;
            border: none;
          }
          .alfaras-chat-trigger {
            bottom: 16px;
            right: 16px;
          }
        }
      `}</style>

      {/* Chat Floating Trigger */}
      <button 
        className="alfaras-chat-trigger" 
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Open AI Fragrance Advisor"
      >
        {isOpen ? (
          <svg viewBox="0 0 24 24">
            <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12 19 6.41Z" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24">
            <path d="M12 2C6.48 2 2 6.48 2 12c0 2.02.6 3.9 1.63 5.48L2.05 22l4.82-1.58C8.28 21.4 10.07 22 12 22c5.52 0 10-4.48 10-10S17.52 2 12 2zm1 14h-2v-2h2v2zm0-4h-2V7h2v5z" />
          </svg>
        )}
      </button>

      {/* Chat window */}
      {isOpen && (
        <div className="alfaras-chat-window">
          {/* Header */}
          <div className="alfaras-chat-header">
            <div className="alfaras-chat-header-info">
              <div className="avatar">
                <svg viewBox="0 0 24 24">
                  <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z" />
                </svg>
              </div>
              <div>
                <div className="alfaras-chat-header-title">Fragrance Advisor</div>
                <div className="alfaras-chat-header-subtitle">AI Concierge • Online</div>
              </div>
            </div>
            <div className="alfaras-chat-header-actions">
              {messages.length > 1 && (
                <button 
                  className="alfaras-chat-btn" 
                  onClick={clearChat}
                  title="Clear Chat History"
                >
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                    <path d="M16 9v10H8V9h8m-1.5-6h-5l-1 1H5v2h14V4h-3.5l-1-1zM18 7H6v12c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7z"/>
                  </svg>
                </button>
              )}
              <button 
                className="alfaras-chat-btn" 
                onClick={() => setIsOpen(false)}
                title="Minimize Advisor"
              >
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                  <path d="M19 13H5v-2h14v2z" />
                </svg>
              </button>
            </div>
          </div>

          {/* Messages Pane */}
          <div className="alfaras-chat-messages">
            {messages.map((msg, index) => (
              <div 
                key={index} 
                className={`alfaras-chat-msg-row ${msg.role === 'user' ? 'user' : 'assistant'}`}
              >
                <div className="alfaras-chat-bubble">{msg.content}</div>
              </div>
            ))}
            
            {isLoading && (
              <div className="alfaras-chat-msg-row assistant">
                <div className="alfaras-chat-typing">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Error Notice */}
          {error && <div className="alfaras-chat-error">{error}</div>}

          {/* Footer Input Area */}
          <div className="alfaras-chat-footer">
            <form onSubmit={handleSend} className="alfaras-chat-input-wrapper">
              <input
                type="text"
                className="alfaras-chat-input"
                placeholder="Ask about scents, shipping, collections..."
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                maxLength={1000}
                disabled={isLoading}
              />
              <button 
                type="submit" 
                className="alfaras-chat-send-btn"
                disabled={!inputValue.trim() || isLoading}
              >
                <svg viewBox="0 0 24 24">
                  <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
                </svg>
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
