import React, { useState, useEffect, useRef } from 'react';

export default function ChatBox({ user = 'Student' }) {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: '👋 Hi! I\'m your SmartSimClass AI assistant. I can help you with:\n\n• Electronics basics (Ohm\'s law, circuits)\n• Circuit simulation questions\n• Component explanations\n• Troubleshooting help\n• Quiz preparation\n\nWhat would you like to learn today?',
      timestamp: new Date().toISOString()
    }
  ]);
  const endRef = useRef(null);

  // Load conversation history from localStorage
  useEffect(() => {
    const savedMessages = localStorage.getItem(`chatHistory_${user}`);
    if (savedMessages) {
      try {
        const parsed = JSON.parse(savedMessages);
        if (parsed.length > 0) {
          setMessages(parsed);
        }
      } catch (err) {
        console.error('Error loading chat history:', err);
      }
    }
  }, [user]);

  // Save conversation history to localStorage
  useEffect(() => {
    if (messages.length > 1) { // Don't save initial message
      localStorage.setItem(`chatHistory_${user}`, JSON.stringify(messages));
    }
  }, [messages, user]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = async () => {
    if (!input.trim()) return;
    const userMsg = input.trim();
    const newMessage = {
      role: 'user',
      text: userMsg,
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, newMessage]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('http://localhost:4000/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMsg, user })
      });

      const data = await res.json();

      if (!res.ok) {
        const err = typeof data === 'string' ? data : (data.error || JSON.stringify(data));
        setMessages(prev => [...prev, {
          role: 'assistant',
          text: `❌ Error: ${err}`,
          timestamp: new Date().toISOString()
        }]);
      } else {
        const reply = typeof data === 'string' ? data : (data.reply || 'No response');
        setMessages(prev => [...prev, {
          role: 'assistant',
          text: reply,
          timestamp: new Date().toISOString()
        }]);
      }
    } catch (err) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        text: `❌ Network error: ${err.message || 'Unable to connect to AI service'}`,
        timestamp: new Date().toISOString()
      }]);
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([{
      role: 'assistant',
      text: '🧹 Chat history cleared! How can I help you today?',
      timestamp: new Date().toISOString()
    }]);
    localStorage.removeItem(`chatHistory_${user}`);
  };

  const onKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div style={{
      width: '100%',
      maxWidth: '700px',
      margin: '0 auto',
      fontFamily: 'Arial, sans-serif',
      backgroundColor: '#f8f9fa',
      borderRadius: '12px',
      boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
      overflow: 'hidden'
    }}>
      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        color: 'white',
        padding: '15px 20px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '18px' }}>🤖 SmartSimClass AI Assistant</h3>
          <p style={{ margin: '5px 0 0 0', fontSize: '14px', opacity: 0.9 }}>
            Hello, {user}! Ready to learn electronics?
          </p>
        </div>
        <button
          onClick={clearChat}
          style={{
            background: 'rgba(255,255,255,0.2)',
            border: 'none',
            color: 'white',
            padding: '8px 12px',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '12px'
          }}
        >
          🗑️ Clear Chat
        </button>
      </div>

      {/* Messages Container */}
      <div style={{
        height: '400px',
        overflowY: 'auto',
        padding: '20px',
        backgroundColor: '#ffffff'
      }}>
        {messages.map((m, i) => (
          <div key={i} style={{
            margin: '12px 0',
            display: 'flex',
            flexDirection: m.role === 'user' ? 'row-reverse' : 'row',
            alignItems: 'flex-start'
          }}>
            {/* Avatar */}
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              backgroundColor: m.role === 'user' ? '#007bff' : '#28a745',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              fontSize: '16px',
              margin: m.role === 'user' ? '0 0 0 12px' : '0 12px 0 0',
              flexShrink: 0
            }}>
              {m.role === 'user' ? '👤' : '🤖'}
            </div>

            {/* Message Bubble */}
            <div style={{
              maxWidth: '75%',
              background: m.role === 'user' ? '#007bff' : '#f1f3f4',
              color: m.role === 'user' ? 'white' : '#333',
              padding: '12px 16px',
              borderRadius: '18px',
              boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
              position: 'relative'
            }}>
              <div style={{
                fontSize: '14px',
                lineHeight: '1.4',
                whiteSpace: 'pre-wrap'
              }}>
                {m.text}
              </div>
              <div style={{
                fontSize: '11px',
                opacity: 0.7,
                marginTop: '6px',
                textAlign: m.role === 'user' ? 'right' : 'left'
              }}>
                {formatTime(m.timestamp)}
              </div>
            </div>
          </div>
        ))}

        {/* Typing Indicator */}
        {loading && (
          <div style={{
            margin: '12px 0',
            display: 'flex',
            alignItems: 'center'
          }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              backgroundColor: '#28a745',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              fontSize: '16px',
              marginRight: '12px'
            }}>
              🤖
            </div>
            <div style={{
              background: '#f1f3f4',
              padding: '12px 16px',
              borderRadius: '18px',
              fontSize: '14px',
              color: '#666'
            }}>
              Thinking...
            </div>
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Input Area */}
      <div style={{
        padding: '20px',
        backgroundColor: '#f8f9fa',
        borderTop: '1px solid #e9ecef'
      }}>
        <div style={{ display: 'flex', gap: '12px' }}>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKey}
            placeholder="Ask me anything about electronics, circuits, or your studies..."
            rows={2}
            style={{
              flex: 1,
              padding: '12px 16px',
              border: '1px solid #ced4da',
              borderRadius: '8px',
              resize: 'none',
              fontSize: '14px',
              fontFamily: 'inherit',
              outline: 'none',
              transition: 'border-color 0.2s'
            }}
            onFocus={(e) => e.target.style.borderColor = '#007bff'}
            onBlur={(e) => e.target.style.borderColor = '#ced4da'}
          />
          <button
            onClick={send}
            disabled={loading || !input.trim()}
            style={{
              padding: '12px 20px',
              backgroundColor: input.trim() && !loading ? '#007bff' : '#6c757d',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: input.trim() && !loading ? 'pointer' : 'not-allowed',
              fontSize: '14px',
              fontWeight: 'bold',
              transition: 'background-color 0.2s',
              minWidth: '80px'
            }}
          >
            {loading ? '⏳' : '📤 Send'}
          </button>
        </div>
        <div style={{
          fontSize: '12px',
          color: '#6c757d',
          marginTop: '8px',
          textAlign: 'center'
        }}>
          Press Enter to send • Shift+Enter for new line
        </div>
      </div>
    </div>
  );
}