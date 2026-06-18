'use client';
import { useState, useEffect, useRef } from 'react';
import { useWebSpeech } from '@/hooks/useWebSpeech';
import { useClassroomSocket } from '@/hooks/useClassroomSocket';
import { Button } from '@/components/ui/button';
import { Mic, MicOff, Send, User } from 'lucide-react';

export default function ClassroomPage() {
  const sessionId = 'demo-session-123';
  const { messages, isConnected, sendMessage } = useClassroomSocket(sessionId);
  const { isListening, transcript, startListening, stopListening, speak, isSupported } = useWebSpeech();
  
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [prevTranscript, setPrevTranscript] = useState('');

  // Auto-scroll chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Speak agent messages when they arrive
  useEffect(() => {
    const lastMessage = messages[messages.length - 1];
    if (lastMessage && lastMessage.agent !== 'You' && lastMessage.agent !== 'System') {
      speak(lastMessage.content, lastMessage.agent);
    }
  }, [messages, speak]);

  // Handle transcript from Web Speech API
  useEffect(() => {
    if (!isListening && transcript.trim().length > 0 && transcript !== prevTranscript) {
      sendMessage(transcript);
      setPrevTranscript(transcript);
    }
  }, [isListening, transcript, sendMessage, prevTranscript]);

  const handleSend = () => {
    if (inputText.trim()) {
      sendMessage(inputText);
      setInputText('');
    }
  };

  const handleMicToggle = () => {
    if (isListening) stopListening();
    else startListening();
  };

  return (
    <div className="flex h-screen w-full bg-slate-950 text-slate-50 font-sans overflow-hidden">
      
      {/* Left Area: The "Classroom Illusion" 3 Avatars */}
      <div className="flex-1 flex flex-col p-8 items-center justify-center relative">
        <h1 className="text-3xl font-bold mb-12 tracking-tight text-white/90">
          Docendo Living Classroom
        </h1>
        
        {/* Avatars Container */}
        <div className="flex justify-center items-end gap-16 relative w-full max-w-5xl h-96">
          
          {/* Leo (Confused) */}
          <AgentAvatar name="Leo" role="The Confused" trust={40} comp={30} color="from-amber-500 to-orange-600" />
          
          {/* Soren (Skeptic) - Center */}
          <div className="transform scale-110 -translate-y-8">
            <AgentAvatar name="Soren" role="The Skeptic" trust={60} comp={85} color="from-indigo-500 to-purple-600" isActive={messages[messages.length-1]?.agent === 'Soren'} />
          </div>

          {/* Maya (Naive) */}
          <AgentAvatar name="Maya" role="The Naive" trust={80} comp={50} color="from-emerald-400 to-teal-500" />
        </div>

        {/* Status indicator */}
        <div className="mt-16 flex items-center space-x-2">
           <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500 animate-pulse'}`} />
           <span className="text-sm text-slate-400">
             {isConnected ? 'Multi-Agent Learning Engine Online' : 'Connecting to Core...'}
           </span>
        </div>
      </div>

      {/* Right Area: Text-Chat Fallback */}
      <div className="w-[400px] bg-slate-900 border-l border-slate-800 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-slate-800 bg-slate-900/50">
          <h2 className="font-semibold text-lg flex items-center gap-2">
            <span className="text-blue-400">#</span> session-log
          </h2>
          <p className="text-xs text-slate-500 mt-1">Fallback text interface</p>
        </div>

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex flex-col ${msg.agent === 'You' ? 'items-end' : 'items-start'}`}>
              <div className="flex items-center space-x-2 mb-1">
                <span className="text-xs font-semibold text-slate-400">{msg.agent}</span>
              </div>
              <div className={`p-3 rounded-xl max-w-[85%] text-sm ${
                msg.type === 'system' ? 'bg-slate-800/50 text-slate-400 italic text-center w-full' :
                msg.agent === 'You' ? 'bg-blue-600 text-white rounded-br-none' : 
                'bg-slate-800 text-slate-200 rounded-bl-none'
              }`}>
                {msg.content}
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 bg-slate-900 border-t border-slate-800">
          {isSupported && (
            <div className="mb-2 text-xs text-slate-400 flex justify-between items-center min-h-[20px]">
              <span>{isListening ? 'Listening...' : 'Voice input ready'}</span>
              <span className="text-blue-400 truncate ml-4 text-right">{transcript}</span>
            </div>
          )}
          
          <div className="flex items-center gap-2">
            {isSupported && (
              <Button 
                variant={isListening ? 'destructive' : 'secondary'} 
                size="icon" 
                onClick={handleMicToggle}
                className={`rounded-full transition-all flex-shrink-0 ${isListening ? 'animate-pulse ring-4 ring-red-500/20' : ''}`}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </Button>
            )}
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Type your response..."
              className="flex-1 bg-slate-800 border border-slate-700 text-sm rounded-full px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-200"
            />
            <Button size="icon" onClick={handleSend} className="rounded-full bg-blue-600 hover:bg-blue-700 flex-shrink-0">
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

    </div>
  );
}

// Subcomponent for Avatar
function AgentAvatar({ name, role, trust, comp, color, isActive = false }: { name: string, role: string, trust: number, comp: number, color: string, isActive?: boolean }) {
  return (
    <div className={`flex flex-col w-48 items-center transition-all duration-500 ${isActive ? 'scale-105 drop-shadow-[0_0_15px_rgba(255,255,255,0.1)]' : 'opacity-70 saturate-50'}`}>
      {/* Visual Avatar Sphere */}
      <div className={`w-32 h-32 rounded-full bg-gradient-to-br ${color} flex items-center justify-center shadow-lg relative overflow-hidden mb-4 border-4 border-slate-800/50 backdrop-blur-xl`}>
        {isActive && (
          <div className="absolute inset-0 bg-white/20 animate-pulse mix-blend-overlay"></div>
        )}
        <User className="w-12 h-12 text-white/80 mix-blend-overlay" />
      </div>
      
      {/* Labels */}
      <h3 className="font-bold text-lg text-slate-100">{name}</h3>
      <p className="text-xs text-slate-400 font-medium mb-3">{role}</p>

      {/* Meters (Cognitive Registry variables) */}
      <div className="w-full space-y-2 bg-slate-900/50 p-3 rounded-lg border border-slate-800">
        <div>
          <div className="flex justify-between text-[10px] uppercase font-bold text-slate-500 mb-1">
            <span>Trust ($T_i$)</span>
            <span className="text-slate-300">{trust}%</span>
          </div>
          <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-blue-500 transition-all duration-1000" style={{ width: `${trust}%` }}></div>
          </div>
        </div>
        <div>
          <div className="flex justify-between text-[10px] uppercase font-bold text-slate-500 mb-1">
            <span>Comp. ($C_i$)</span>
            <span className="text-slate-300">{comp}%</span>
          </div>
          <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-emerald-500 transition-all duration-1000" style={{ width: `${comp}%` }}></div>
          </div>
        </div>
      </div>
    </div>
  );
}
