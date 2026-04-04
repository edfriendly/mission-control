import React, { useState } from 'react';
import { Send, MessageSquare, Sparkles } from 'lucide-react';
import './ChatTab.css';

function ChatTab() {
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([
    {
      id: 1,
      role: 'assistant',
      content: 'Hi! I\'m Clio 🦋 This chat interface is in development. For now, please use the main OpenClaw chat or TUI to interact with me.',
      timestamp: new Date()
    }
  ]);

  const handleSend = () => {
    if (!message.trim()) return;

    // Add user message
    const userMsg = {
      id: messages.length + 1,
      role: 'user',
      content: message,
      timestamp: new Date()
    };

    // Stub response
    const assistantMsg = {
      id: messages.length + 2,
      role: 'assistant',
      content: 'Chat integration is coming soon! For now, this is just a UI mockup. Once connected, you\'ll be able to chat with me directly from Mission Control.',
      timestamp: new Date()
    };

    setMessages([...messages, userMsg, assistantMsg]);
    setMessage('');
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="chat-tab">
      <div className="tab-header">
        <h2>Chat with Clio</h2>
        <div className="chat-status glass-card">
          <Sparkles size={16} />
          <span>Interface Preview</span>
        </div>
      </div>

      <div className="chat-container glass-card">
        <div className="messages-area">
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
                <div className="message-text">{msg.content}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="input-area">
          <div className="input-wrapper glass-dark">
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type your message... (Shift+Enter for new line)"
              rows={1}
              className="message-input"
            />
            <button
              className="send-btn"
              onClick={handleSend}
              disabled={!message.trim()}
            >
              <Send size={20} />
            </button>
          </div>
        </div>
      </div>

      <div className="chat-info glass-card">
        <MessageSquare size={24} />
        <div>
          <h4>Development Note</h4>
          <p>
            This chat interface is a UI preview. To enable full chat integration, the backend
            needs to connect to OpenClaw's message routing system. For now, please use:
          </p>
          <ul>
            <li><strong>Web Chat:</strong> Main OpenClaw interface</li>
            <li><strong>TUI:</strong> <code>openclaw tui</code> from terminal</li>
            <li><strong>Mobile Apps:</strong> iOS/Android companion apps</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default ChatTab;
