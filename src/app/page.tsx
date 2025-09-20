'use client';

import { useEffect, useState } from 'react';
import { useEventSource } from '@/lib/useEventSource';

interface Message {
  id: number;
  content: string;
  timestamp: string;
}

export default function Home() {
  const { data: sseData, error: sseError } = useEventSource('http://localhost:3001/events');
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessageText, setNewMessageText] = useState('');
  const [restError, setRestError] = useState<string | null>(null);

  // Helper to add message only if it doesn't exist
  const addMessage = (newMessage: Message) => {
    setMessages((prev) => {
      if (prev.some((msg) => msg.id === newMessage.id)) {
        console.log('Duplicate message ignored:', newMessage);
        return prev;
      }
      return [...prev, newMessage];
    });
  };

  // Fetch initial messages from REST API
  useEffect(() => {
    fetch('http://localhost:3001/messages')
      .then(res => {
        if (!res.ok) throw new Error('Failed to fetch messages');
        return res.json();
      })
      .then((fetchedMessages: Message[]) => {
        fetchedMessages.forEach(addMessage);
      })
      .catch(err => {
        console.error('Fetch error:', err);
        setRestError(err.message);
      });
  }, []);

  // Handle SSE data
  useEffect(() => {
    if (sseData) {
      try {
        const newMessage = JSON.parse(sseData);
        if (newMessage.id && newMessage.content && newMessage.timestamp) {
          addMessage(newMessage);
        } else {
          console.warn('Invalid SSE message:', newMessage);
        }
      } catch (err) {
        console.error('Error parsing SSE data:', err, 'Data:', sseData);
      }
    }
  }, [sseData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Form submitted:', newMessageText);
    if (!newMessageText.trim()) return;

    try {
      const response = await fetch('http://localhost:3001/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: newMessageText }),
      });

      if (!response.ok) throw new Error('Failed to send message');
      const newMessage = await response.json();
      addMessage(newMessage);
      setNewMessageText('');
    } catch (err: any) {
      console.error('Submit error:', err);
      setRestError(err.message);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4">
      <h1 className="text-2xl font-bold mb-4">Server-Sent Events + REST with Next.js 15</h1>

      {/* SSE Section */}
      {sseError && <p className="text-red-500 dark:text-red-400 mb-4">SSE Error: {sseError}</p>}
      <div className="bg-blue-100 dark:bg-blue-900 p-4 rounded-lg mb-6 w-full max-w-md">
        <h2 className="text-lg font-semibold mb-2 dark:text-blue-100">SSE Stream:</h2>
        <p className="text-sm dark:text-blue-100">{sseData || 'Waiting for SSE messages...'}</p>
      </div>

      {/* REST Section */}
      {restError && <p className="text-red-500 dark:text-red-400 mb-4">REST Error: {restError}</p>}
      <div className="bg-green-100 dark:bg-green-900 p-4 rounded-lg mb-6 w-full max-w-md">
        <h2 className="text-lg font-semibold mb-2 dark:text-green-100">REST Messages:</h2>
        <ul className="space-y-1">
          {messages.map(msg => (
            <li key={msg.id} className="flex items-center justify-between text-sm p-1 px-2 bg-white dark:bg-gray-800 rounded dark:text-green-100 hover:bg-gray-100 dark:hover:bg-gray-700">
              <span>{msg.content}</span> <span className='text-xs'>({new Date(msg.timestamp).toLocaleTimeString()})</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Form to POST new message */}
      <form onSubmit={handleSubmit} className="w-full max-w-md">
        <input
          type="text"
          value={newMessageText}
          onChange={(e) => {
            console.log('Input changed:', e.target.value);
            setNewMessageText(e.target.value);
          }}
          placeholder="Enter a message..."
          className="w-full p-2 border rounded mb-2 text-black dark:text-white dark:bg-gray-900"
        />
        <button type="submit" className="w-full cursor-pointer p-2 bg-blue-500 dark:bg-blue-700 hover:!text-white rounded hover:!bg-blue-600 dark:hover:!bg-blue-800 transition-colors">
          Send Message (REST POST)
        </button>
      </form>
    </main>
  );
}