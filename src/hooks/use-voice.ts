'use client';

import { useState, useCallback, useEffect, useRef } from 'react';

declare global {
  interface SpeechRecognitionEvent extends Event {
    resultIndex: number;
    results: {
      length: number;
      item(index: number): {
        isFinal: boolean;
        length: number;
        item(index: number): { transcript: string; confidence: number };
        [index: number]: { transcript: string; confidence: number };
      };
      [index: number]: {
        isFinal: boolean;
        length: number;
        item(index: number): { transcript: string; confidence: number };
        [index: number]: { transcript: string; confidence: number };
      };
    };
  }

  interface SpeechRecognitionErrorEvent extends Event {
    error: string;
    message?: string;
  }

  interface SpeechRecognition extends EventTarget {
    continuous: boolean;
    interimResults: boolean;
    lang: string;
    maxAlternatives: number;
    onresult: ((event: SpeechRecognitionEvent) => void) | null;
    onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
    onend: (() => void) | null;
    start(): void;
    stop(): void;
    abort(): void;
  }

  interface Window {
    SpeechRecognition: new () => SpeechRecognition;
    webkitSpeechRecognition: new () => SpeechRecognition;
  }
}

interface UseVoiceOptions {
  onResult?: (result: string) => void;
  onInterimResult?: (result: string) => void;
  language?: string;
  continuous?: boolean;
}

interface UseVoiceReturn {
  isListening: boolean;
  transcript: string;
  confidence: number | null;
  start: () => Promise<void>;
  stop: () => void;
  isSupported: boolean;
  error: string | null;
}

export function useVoice(options: UseVoiceOptions = {}): UseVoiceReturn {
  const { onResult, onInterimResult, language = 'en-US', continuous = false } = options;

  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [confidence, setConfidence] = useState<number | null>(null);
  const [isSupported, setIsSupported] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const isSupportedRef = useRef(false);

  useEffect(() => {
    isSupportedRef.current = 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window;
    setIsSupported(isSupportedRef.current);
  }, []);

  const start = useCallback(async () => {
    if (!isSupportedRef.current) {
      setError('Voice recognition is not supported in this browser.');
      return;
    }

    setError(null);
    setTranscript('');

    try {
      const SpeechRecognitionClass = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognition = new SpeechRecognitionClass();
      recognitionRef.current = recognition;

      recognition.lang = language;
      recognition.continuous = continuous;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          if (result.isFinal) {
            finalTranscript += result[0].transcript;
          } else {
            interimTranscript += result[0].transcript;
          }
        }

        if (finalTranscript) {
          setTranscript(finalTranscript);
          setConfidence(event.results[event.results.length - 1]?.[0]?.confidence || null);
          onResult?.(finalTranscript);
        } else {
          setTranscript(interimTranscript);
          onInterimResult?.(interimTranscript);
        }
      };

      recognition.onerror = (event) => {
        setError(event.error);
        setIsListening(false);
        recognitionRef.current = null;
      };

      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
      };

      recognition.start();
      setIsListening(true);
    } catch (err) {
      setError('Failed to start voice recognition');
      setIsListening(false);
    }
  }, [language, continuous, onResult, onInterimResult]);

  const stop = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore
        }
      }
    };
  }, []);

  return { isListening, transcript, confidence, start, stop, isSupported, error };
}