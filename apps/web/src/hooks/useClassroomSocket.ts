'use client';
import { useState, useEffect, useCallback, useRef } from 'react';

export interface ClassroomMessage {
  agent: string;
  content: string;
  type: 'message' | 'system';
  trust_delta?: number;
  comprehension_delta?: number;
}

export function useClassroomSocket(sessionId: string, email: string = 'student@docendo.edu') {
  const [messages, setMessages] = useState<ClassroomMessage[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [agentStates, setAgentStates] = useState<{
    soren: { trust: number; comp: number };
    leo: { trust: number; comp: number };
    maya: { trust: number; comp: number };
  }>({
    soren: { trust: 60, comp: 85 },
    leo: { trust: 40, comp: 30 },
    maya: { trust: 80, comp: 50 }
  });
  const socketRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!sessionId) return;

    // Use .env.local WS URL or fallback to localhost
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8000';
    const ws = new WebSocket(`${wsUrl}/ws/classroom/${sessionId}?email=${encodeURIComponent(email)}`);

    ws.onopen = () => {
      setIsConnected(true);
      console.log('Connected to Docendo Agent Runtime');
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as ClassroomMessage & { trust_delta?: number; comprehension_delta?: number };
        
        // Handle cognitive state updates
        if (data.type === 'system' && data.agent && (data.trust_delta !== undefined || data.comprehension_delta !== undefined)) {
          const agentKey = data.agent.toLowerCase() as 'soren' | 'leo' | 'maya';
          setAgentStates((prev) => {
            const current = prev[agentKey];
            if (!current) return prev;
            return {
              ...prev,
              [agentKey]: {
                trust: Math.max(0, Math.min(100, current.trust + (data.trust_delta || 0))),
                comp: Math.max(0, Math.min(100, current.comp + (data.comprehension_delta || 0)))
              }
            };
          });
        }
        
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
  }, [sessionId, email]);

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
    sendMessage,
    agentStates
  };
}

