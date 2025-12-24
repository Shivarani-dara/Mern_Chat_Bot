import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import './App.css';

const API_URL = 'http://localhost:8080';

function App() {
  const [threads, setThreads] = useState([]);
  const [currentThread, setCurrentThread] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load threads on mount
  useEffect(() => {
    loadThreads();
  }, []);

  // Load all threads
  const loadThreads = async () => {
    try {
      const response = await axios.get(`${API_URL}/threads`);
      setThreads(response.data.threads);
    } catch (error) {
      console.error('Error loading threads:', error);
    }
  };

  // Create new thread
  const createNewThread = async () => {
    try {
      const response = await axios.post(`${API_URL}/threads`, {
        title: 'New Chat'
      });
      const newThread = response.data.thread;
      setThreads([newThread, ...threads]);
      setCurrentThread(newThread);
      setMessages([]);
      return newThread;
    } catch (error) {
      console.error('Error creating thread:', error);
      return null;
    }
  };

  // Load thread messages
  const loadThread = async (threadId) => {
    try {
      const response = await axios.get(`${API_URL}/threads/${threadId}`);
      setCurrentThread(response.data.thread);
      setMessages(response.data.thread.messages);
    } catch (error) {
      console.error('Error loading thread:', error);
    }
  };

  // Send message
  const sendMessage = async (e) => {
    e.preventDefault();

    if (!input.trim()) return;

    let threadToUse = currentThread;

    // Create thread if none exists
    if (!currentThread) {
      threadToUse = await createNewThread();
    }

    if (threadToUse) {
      sendMessageToThread(input, threadToUse);
    }
  };

  const sendMessageToThread = async (message, thread = currentThread) => {
    const userMessage = { role: 'user', content: message, timestamp: new Date() };
    setMessages([...messages, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const response = await axios.post(
        `${API_URL}/threads/${thread.threadId}/messages`,
        { message }
      );

      console.log('Response from backend:', response.data);
      setMessages(prev => [...prev, response.data.lastMessage]);
      loadThreads(); // Refresh thread list
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Error sending message');
    } finally {
      setLoading(false);
    }
  };

  // Delete thread
  const deleteThread = async (threadId) => {
    try {
      await axios.delete(`${API_URL}/threads/${threadId}`);
      setThreads(threads.filter(t => t.threadId !== threadId));
      if (currentThread?.threadId === threadId) {
        setCurrentThread(null);
        setMessages([]);
      }
    } catch (error) {
      console.error('Error deleting thread:', error);
    }
  };

  return (
    <div className="App">
      {/* Sidebar */}
      <div className="sidebar">
        <button className="new-chat-btn" onClick={createNewThread}>
          + New Chat
        </button>
        
        <div className="threads-list">
          {threads.map(thread => (
            <div
              key={thread.threadId}
              className={`thread-item ${currentThread?.threadId === thread.threadId ? 'active' : ''}`}
              onClick={() => loadThread(thread.threadId)}
            >
              <span className="thread-title">{thread.title}</span>
              <button
                className="delete-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  deleteThread(thread.threadId);
                }}
              >
                🗑️
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Chat Area */}
      <div className="chat-container">
        <div className="chat-header">
          <h2>{currentThread?.title || 'Select or create a chat'}</h2>
        </div>

        <div className="messages-container">
          {messages.length === 0 && !currentThread && (
            <div className="welcome-message">
              <h1>👋 Welcome to AI Chatbot</h1>
              <p>Start a conversation by typing a message below</p>
            </div>
          )}

          {messages.map((msg, index) => (
            <div key={index} className={`message ${msg.role}`}>
              <div className="message-content">
                <strong>{msg.role === 'user' ? 'You' : 'AI'}:</strong>
                <p>{msg.content}</p>
              </div>
            </div>
          ))}

          {loading && (
            <div className="message assistant">
              <div className="message-content">
                <strong>AI:</strong>
                <p className="typing">Thinking...</p>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        <form className="input-container" onSubmit={sendMessage}>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your message..."
            disabled={loading}
          />
          <button type="submit" disabled={loading || !input.trim()}>
            Send
          </button>
        </form>
      </div>
    </div>
  );
}

export default App;