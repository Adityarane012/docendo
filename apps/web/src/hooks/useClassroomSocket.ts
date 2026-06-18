'use client';
import { useState, useEffect, useCallback, useRef } from 'react';

export interface ClassroomMessage {
  agent: string;
  content: string;
  type: 'message' | 'system';
  trust_delta?: number;
  comprehension_delta?: number;
}

export function useClassroomSocket(sessionId: string) {
  const [messages, setMessages] = useState<ClassroomMessage[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!sessionId) return;

    // Use .env.local WS URL or fallback to localhost
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8000';
    const ws = new WebSocket(`${wsUrl}/ws/classroom/${sessionId}`);

    ws.onopen = () => {
      setIsConnected(true);
      console.log('Connected to Docendo Agent Runtime');
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as ClassroomMessage;
        setMessages((prev) => [...prev, data]);
      } catch (e) {
        console.error("Failed to parse WebSocket message:", e);
      }
    };

    ws.onclose = () => {
      setIsConnected(false);
      console.log('Disconnected from Docendo Agent Runtime');
    };

    socketRef.current = ws;

    return () => {
      ws.close();
    };
  }, [sessionId]);

  const sendMessage = useCallback((text: string) => {
    if (socketRef.current && isConnected) {
      // Optimistically add user message to chat feed
      const userMessage: ClassroomMessage = {
        agent: 'You',
        content: text,
        type: 'message'
      };
      setMessages((prev) => [...prev, userMessage]);
      
      // Send text payload to FastAPI
      socketRef.current.send(JSON.stringify({ content: text }));
    } else {
      console.warn("WebSocket is not connected.");
    }
  }, [isConnected]);

  return {
    messages,
    isConnected,
    sendMessage
  };
}
