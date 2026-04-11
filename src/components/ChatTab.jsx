import React, { useState, useEffect, useRef } from 'react';
import { Send, MessageSquare, Loader } from 'lucide-react';
import './ChatTab.css';

function ChatTab() {
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);
  const pollRef = useRef(null);

  useEffect(() => {
    fetchMessages();
    pollRef.current = setInterval(fetchMessages, 3000);
    return () => clearInterval(pollRef.current);
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchMessages = async () => {
    try {
      const res = await fetch('/api/chat/messages');
      const data = await res.json();
      setMessages(data);
    } catch (_) {}
  };

  const handleSend = async () => {
    if (!message.trim() || sending) return;
    setSending(true);
    const text = message;
    setMessage('');
    try {
      await fetch('/api/chat/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: text })
      });
      await fetchMessages();
    } catch (err) {
      console.error('Send failed:', err);
    } finally {
      setSending(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const hasPending = messages.some(m => m.status === 'pending');

  return (
    <div className="chat-tab">
      <div className="tab-header">
        <h2>Chat with Clio</h2>
        <div className={`chat-status glass-card ${hasPending ? 'thinking' : 'ready'}`}>
          {hasPending ? <><Loader size={16} className="spin" /> <span>Thinking...</span></> : <><MessageSquare size={16} /><span>Ready</span></>}
        </div>
      </div>

      <div className="chat-container glass-card">
        <div className="messages-area">
          {messages.length === 0 && (
            <div className="empty-chat">
              <p>Start a conversation with Clio</p>
            </div>
          )}
          {messages.map((msg) => (
            <div key={msg.id} className={`message ${msg.role}`}>
              <div className="message-avatar">
                {msg.role === 'assistant' ? '🦋' : '👨‍💻'}
              </div>
              <div className="message-content">
                <div className="message-header">
                  <span className="message-author">
                    {msg.role === 'assistant' ? 'Clio' : 'You'}
                  </span>
                  <span className="message-time">{formatTime(msg.timestamp)}</span>
                </div>
                {msg.status === 'pending' ? (
                  <div className="message-text pending">
                    <Loader size={14} className="spin" /> thinking...
                  </div>
                ) : (
                  <div className="message-text">{msg.content}</div>
                )}
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        <div className="input-area">
          <div className="input-wrapper glass-dark">
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Message Clio... (Shift+Enter for new line)"
              rows={1}
              className="message-input"
              disabled={sending || hasPending}
            />
            <button
              className="send-btn"
              onClick={handleSend}
              disabled={!message.trim() || sending || hasPending}
            >
              <Send size={20} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ChatTab;
