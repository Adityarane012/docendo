'use client';
import { useState, useEffect, useCallback } from 'react';

// Extending window object for TypeScript since SpeechRecognition is non-standard
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export function useWebSpeech() {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [recognition, setRecognition] = useState<any>(null);
  
  // Voices cache
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    // Initialize Speech Recognition
    if (typeof window !== 'undefined') {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        const reco = new SpeechRecognition();
        reco.continuous = false;
        reco.interimResults = true; // Provides real-time typing effect
        reco.lang = 'en-US';

        reco.onresult = (event: any) => {
          let currentTranscript = '';
          for (let i = event.resultIndex; i < event.results.length; ++i) {
            currentTranscript += event.results[i][0].transcript;
          }
          setTranscript(currentTranscript);
        };

        reco.onerror = (event: any) => {
          console.error("Speech recognition error", event.error);
          setIsListening(false);
        };

        reco.onend = () => {
          setIsListening(false);
        };

        setRecognition(reco);
      } else {
        console.warn("SpeechRecognition API not supported in this browser. Fallback to text chat.");
      }

      // Initialize Voices for TTS
      const loadVoices = () => {
        setVoices(window.speechSynthesis.getVoices());
      };
      
      loadVoices();
      if (speechSynthesis.onvoiceschanged !== undefined) {
        speechSynthesis.onvoiceschanged = loadVoices;
      }
    }
  }, []);

  const startListening = useCallback(() => {
    if (recognition) {
      setTranscript('');
      recognition.start();
      setIsListening(true);
    }
  }, [recognition]);

  const stopListening = useCallback(() => {
    if (recognition) {
      recognition.stop();
      setIsListening(false);
    }
  }, [recognition]);

  const speak = useCallback((text: string, agentName: string) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      // Cancel any ongoing speech so they don't talk over each other
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      
      // Determine voice based on agent name
      let selectedVoice;
      if (agentName.toLowerCase() === 'maya') {
        selectedVoice = voices.find(v => v.name.includes('Female') || v.name.includes('Samantha') || v.name.includes('Zira'));
      } else if (agentName.toLowerCase() === 'leo') {
        selectedVoice = voices.find(v => v.name.includes('Male') || v.name.includes('Alex') || v.name.includes('David'));
      } else {
        // Soren default
        selectedVoice = voices.find(v => v.name.includes('Daniel') || v.name.includes('Google US English'));
      }

      if (selectedVoice) {
        utterance.voice = selectedVoice;
      }
      
      utterance.rate = 1.0;
      utterance.pitch = agentName === 'Maya' ? 1.2 : 0.9;
      
      window.speechSynthesis.speak(utterance);
    }
  }, [voices]);

  return {
    isListening,
    transcript,
    startListening,
    stopListening,
    speak,
    isSupported: !!recognition
  };
}
