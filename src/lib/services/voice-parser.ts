import { voiceProductSchema, type VoiceProductInput } from '@/lib/schemas/voice';

export interface VoiceParseResult {
  success: boolean;
  data?: VoiceProductInput;
  error?: string;
  confidence?: number;
}

export class VoiceParser {
  private recognition: SpeechRecognition | null = null;
  private isSupported: boolean;

  constructor() {
    this.isSupported = 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window;
  }

  get supported(): boolean {
    return this.isSupported;
  }

  async startListening(): Promise<VoiceParseResult> {
    if (!this.isSupported) {
      return {
        success: false,
        error: 'Voice recognition is not supported in this browser. Please use Chrome or Edge.',
      };
    }

    const SpeechRecognitionClass = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionClass) {
      return {
        success: false,
        error: 'SpeechRecognition API not available.',
      };
    }

    return new Promise((resolve) => {
      const recognition = new SpeechRecognitionClass();
      this.recognition = recognition;
      recognition.lang = 'en-US';
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        const transcript = event.results[0]?.[0]?.transcript || '';
        const confidence = event.results[0]?.[0]?.confidence || 0;
        const parsed = this.parseTranscript(transcript);
        resolve({
          success: parsed.success,
          data: parsed.data,
          error: parsed.error,
          confidence,
        });
        this.recognition = null;
      };

      recognition.onerror = (event) => {
        this.recognition = null;
        let errorMsg = 'Voice recognition failed';
        switch (event.error) {
          case 'no-speech':
            errorMsg = 'No speech detected. Please try again.';
            break;
          case 'not-allowed':
            errorMsg = 'Microphone access denied. Please allow microphone permissions.';
            break;
          case 'network':
            errorMsg = 'Network error. Voice recognition requires an internet connection.';
            break;
          case 'aborted':
            errorMsg = 'Voice input was cancelled.';
            break;
        }
        resolve({ success: false, error: errorMsg });
      };

      recognition.onend = () => {
        this.recognition = null;
      };

      try {
        recognition.start();
      } catch (err) {
        resolve({ success: false, error: 'Failed to start voice recognition' });
      }
    });
  }

  private parseTranscript(transcript: string): VoiceParseResult {
    const lower = transcript.toLowerCase().trim();

    const priceMatch = lower.match(/(\d+(?:\s*,\s*\d+)*(?:\.\d+)?)\s*(?:naira|₦|ngn|dollars?|\$)/i);
    const price = priceMatch ? parseFloat(priceMatch[1].replace(/,/g, '')) : undefined;

    const yardMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:yards?|yard|meters?|meter|metres?|metre|pcs|pieces)/i);
    const quantity = yardMatch ? parseFloat(yardMatch[1]) : undefined;

    const unitMatch = lower.match(/(yards?|meters?|metres?|pieces|pcs)/i);
    const unit = unitMatch ? this.normalizeUnit(unitMatch[1]) : undefined;

    const colorMatch = lower.match(/\b(red|blue|green|yellow|orange|purple|pink|black|white|brown|cream|gold|silver|gray|grey|navy|maroon|teal|lavender|beige|khaki|burgundy|olive|coral|indigo)\b/gi);
    const colors = colorMatch ? [...new Set(colorMatch.map((c) => c.charAt(0).toUpperCase() + c.slice(1).toLowerCase()))] : undefined;

    const typeMatch = lower.match(/\b(ankara|lace|cotton|silk|polyester|denim|chiffon|jersey|plain|floral|geometric|striped|solid|premium|budget|special)\b/gi);
    const collections = typeMatch ? typeMatch.map((t) => t.charAt(0).toUpperCase() + t.slice(1).toLowerCase()) : undefined;

    const titleMatch = lower.replace(/^(I have|there is|there are|got|received|new\s+stock|stock\s+arrived)\s*[:.]?\s*/i, '').trim();
    const title = titleMatch.length > 0 ? titleMatch.charAt(0).toUpperCase() + titleMatch.slice(1) : undefined;

    const data = voiceProductSchema.safeParse({
      title,
      price,
      colors,
      collections,
      quantity,
      unit,
    });

    if (!data.success) {
      return { success: false, error: 'Could not parse voice input into structured product data' };
    }

    return { success: true, data: data.data };
  }

  private normalizeUnit(unit: string): 'yards' | 'meters' | 'pieces' {
    const lower = unit.toLowerCase();
    if (lower.startsWith('yard') || lower === 'yards') return 'yards';
    if (lower.startsWith('meter') || lower === 'meters' || lower === 'metres') return 'meters';
    return 'pieces';
  }

  parse(transcript: string): VoiceParseResult {
    return this.parseTranscript(transcript);
  }

  stop(): void {
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch {
        // Ignore errors when stopping
      }
      this.recognition = null;
    }
  }
}