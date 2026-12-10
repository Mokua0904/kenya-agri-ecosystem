import { useState, useRef, useEffect, useCallback } from 'react';
import { Mic, MicOff, X, Send, Volume2, VolumeX, Loader2, Bot, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { askMkulimaBot, Message } from '../utils/gemini';

// Language options with BCP-47 codes for Web Speech API
const LANGUAGES = [
  { code: 'en-KE', label: 'English', name: 'English' },
  { code: 'sw-KE', label: 'Kiswahili', name: 'Swahili' },
];

const WELCOME_MESSAGES: Record<string, string> = {
  'en-KE': 'Hello! I am MkulimaBot, your AI agriculture assistant. Ask me about crops, pests, soil health, market prices, or government schemes.',
  'sw-KE': 'Jambo! Mimi ni MkulimaBot, msaidizi wako wa kilimo wa AI. Niulize kuhusu mazao, wadudu, afya ya udongo, bei za soko, au mipango ya serikali.',
};

// UI strings per language
const UI_STRINGS: Record<string, {
  placeholder: string;
  listening: string;
  loading: string;
  stop: string;
  subtext: string;
  listenIcon: string;
}> = {
  'en-KE': {
    placeholder: 'Type or use the mic to speak...',
    listening: 'Listening... speak now',
    loading: 'Thinking...',
    stop: 'Stop',
    subtext: 'Powered by Gemini AI • Use Chrome for best voice experience',
    listenIcon: 'Listening...',
  },
  'sw-KE': {
    placeholder: 'Andika au tumia kipaza sauti kuzungumza...',
    listening: 'Nasikiliza... zungumza sasa',
    loading: 'Nafikiri...',
    stop: 'Simama',
    subtext: 'Inaendeshwa na Gemini AI • Tumia Chrome kwa uzoefu bora wa sauti',
    listenIcon: 'Nasikiliza...',
  },
};

// Type shims for Web Speech API
type SpeechRecognitionType = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
};
type SpeechRecognitionResultEvent = {
  resultIndex: number;
  results: SpeechRecognitionResultList;
};
declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognitionType;
    webkitSpeechRecognition: new () => SpeechRecognitionType;
  }
}

export default function MkulimaBot() {
  const { i18n } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [apiKeyMissing, setApiKeyMissing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [pulseAnim, setPulseAnim] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  // Map the i18n language (en/sw) to the BCP-47 code
  const langMap: Record<string, string> = {
    en: 'en-KE', 
    sw: 'sw-KE'
  };
  const selectedLang = langMap[i18n.language?.split('-')[0]] || 'en-KE';
  const ui = UI_STRINGS[selectedLang] || UI_STRINGS['en-KE'];

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognitionType | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const conversationRef = useRef<Message[]>([]);

  useEffect(() => {
    conversationRef.current = messages;
  }, [messages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, transcript]);

  useEffect(() => {
    const loadVoices = () => {
      const v = window.speechSynthesis.getVoices();
      if (v.length > 0) setVoices(v);
    };
    loadVoices();
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      const welcome = WELCOME_MESSAGES[selectedLang] || WELCOME_MESSAGES['en-KE'];
      setMessages([{ role: 'model', text: welcome }]);
      if (ttsEnabled) speak(welcome, selectedLang);
      
      // Pre-request microphone permission so STT works instantly when mic is tapped
      navigator.mediaDevices?.getUserMedia({ audio: true })
        .then(stream => stream.getTracks().forEach(t => t.stop()))
        .catch(() => console.warn('Mic permission denied'));
    }
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!isOpen) {
      window.speechSynthesis?.cancel();
      setIsSpeaking(false);
    }
  }, [isOpen]);

  useEffect(() => {
    const handler = () => setIsOpen(true);
    window.addEventListener('mkulimabot:open', handler);
    return () => window.removeEventListener('mkulimabot:open', handler);
  }, []);

  const speakChunked = useCallback((text: string, lang: string) => {
    if (!window.speechSynthesis || !ttsEnabled) return;
    window.speechSynthesis.cancel();

    // Remove emojis and markdown-style symbols for cleaner speech
    const cleanText = text
      .replace(/[^\u0000-\u007F\u0900-\u097F\u0A00-\u0A7F\u0B00-\u0B7F\u0B80-\u0BFF\u0C00-\u0C7F\u0C80-\u0CFF\u0D00-\u0D7F\u0D80-\u0DFF\s.,!?]/g, '')
      .replace(/\n+/g, '. ')
      .trim();

    if (!cleanText) return;

    // Split into sentence-level chunks (~100 chars) to avoid Chrome's ~15s cutoff bug
    const sentences = cleanText.match(/[^.!?।]+[.!?।]*/g) || [cleanText];
    let i = 0;

    const speakNext = () => {
      if (i >= sentences.length) {
        setIsSpeaking(false);
        return;
      }
      const chunk = sentences[i++].trim();
      if (!chunk) { speakNext(); return; }

      const utterance = new SpeechSynthesisUtterance(chunk);
      utterance.lang = lang;
      utterance.rate = 0.9;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;

      const match = voices.find((v) =>
        v.lang === lang ||
        v.lang.replace('_', '-') === lang ||
        v.lang.startsWith(lang.split('-')[0])
      );
      if (match) utterance.voice = match;

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = speakNext;
      utterance.onerror = () => { setIsSpeaking(false); };
      window.speechSynthesis.speak(utterance);
    };

    // Chrome bug workaround: speechSynthesis can silently pause — keep nudging it
    const resumeTimer = setInterval(() => {
      if (!window.speechSynthesis.speaking) {
        clearInterval(resumeTimer);
      } else {
        window.speechSynthesis.pause();
        window.speechSynthesis.resume();
      }
    }, 10000);

    speakNext();
  }, [voices, ttsEnabled]);

  const speak = speakChunked;

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || isLoading) return;
    const trimmed = text.trim();

    const newUserMsg: Message = { role: 'user', text: trimmed };
    setMessages((prev) => [...prev, newUserMsg]);
    setInputText('');
    setTranscript('');
    setIsLoading(true);
    setPulseAnim(false);

    try {
      // Pass the full BCP-47 lang code so gemini.ts knows the user's preference
      const botReply = await askMkulimaBot(conversationRef.current, trimmed, selectedLang);
      const botMsg: Message = { role: 'model', text: botReply };
      setMessages((prev) => [...prev, botMsg]);
      if (ttsEnabled) speak(botReply, selectedLang);
    } catch (err: unknown) {
      const error = err as Error;
      if (error.message === 'GEMINI_API_KEY_MISSING') {
        setApiKeyMissing(true);
      }
      const errMsg: Message = {
        role: 'model',
        text: error.message === 'GEMINI_API_KEY_MISSING'
          ? 'API key not found. Please set VITE_GEMINI_API_KEY in frontend/.env and restart the server.'
          : `${error.message}`,
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, selectedLang, ttsEnabled, speak]);

  const toggleListening = useCallback(() => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      setPulseAnim(false);
      return;
    }

    const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionAPI) {
      alert('Speech recognition is not supported in this browser. Please use Google Chrome.');
      return;
    }

    const recognition = new SpeechRecognitionAPI();
    recognition.lang = selectedLang;
    recognition.interimResults = true;
    recognition.continuous = false;
    recognitionRef.current = recognition;

    recognition.onstart = () => {
      setIsListening(true);
      setPulseAnim(true);
      setTranscript('');
      window.speechSynthesis?.cancel();
    };

    recognition.onresult = (event: SpeechRecognitionResultEvent) => {
      let interim = '';
      let final = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript;
        if (event.results[i].isFinal) final += t;
        else interim += t;
      }
      setTranscript(final || interim);
      if (final) {
        recognition.stop();
        sendMessage(final);
      }
    };

    recognition.onerror = () => {
      setIsListening(false);
      setPulseAnim(false);
    };

    recognition.onend = () => {
      setIsListening(false);
      setPulseAnim(false);
    };

    recognition.start();
  }, [isListening, selectedLang, sendMessage]);

  // Reset chat when user changes language
  useEffect(() => {
    if (isOpen) {
      setMessages([]);
      window.speechSynthesis?.cancel();
      setTimeout(() => {
        const welcome = WELCOME_MESSAGES[selectedLang] || WELCOME_MESSAGES['en-KE'];
        setMessages([{ role: 'model', text: welcome }]);
        if (ttsEnabled) speak(welcome, selectedLang);
      }, 100);
    }
  }, [selectedLang]); // eslint-disable-line react-hooks/exhaustive-deps

  const currentLang = LANGUAGES.find((l) => l.code === selectedLang) || LANGUAGES[0];

  return (
    <>
      {/* Floating Trigger Button */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
        {!isOpen && (
          <div className="flex items-center gap-2 bg-white rounded-full shadow-lg px-3 py-2 border border-terracotta/20 animate-bounce-slow">
            <span className="text-xs font-semibold text-terracotta">MkulimaBot</span>
          </div>
        )}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={`relative w-16 h-16 rounded-full shadow-2xl flex items-center justify-center transition-all duration-300 ${
            isOpen
              ? 'bg-danger hover:bg-danger-dark rotate-0'
              : 'bg-gradient-to-br from-terracotta to-terracotta-dark hover:from-terracotta-dark hover:to-terracotta'
          }`}
          style={{ boxShadow: isOpen ? '' : '0 0 0 4px rgba(224,139,90,0.2), 0 8px 32px rgba(224,139,90,0.35)' }}
          title={isOpen ? 'Close MkulimaBot' : 'Open MkulimaBot — your farming assistant'}
        >
          {isOpen ? (
            <X className="w-7 h-7 text-white" />
          ) : (
            <>
              <Bot className="w-8 h-8 text-white" />
              {isSpeaking && (
                <span className="absolute top-0 right-0 w-4 h-4 bg-info rounded-full border-2 border-white animate-ping" />
              )}
            </>
          )}
        </button>
      </div>

      {/* Chat Panel */}
      {isOpen && (
        <div className="fixed bottom-28 right-6 z-50 w-[370px] max-w-[calc(100vw-24px)] bg-white rounded-3xl shadow-2xl border border-border flex flex-col overflow-hidden"
          style={{ height: '520px', animation: 'slideUp 0.25s ease-out' }}>

          {/* Header */}
          <div className="bg-gradient-to-r from-terracotta to-terracotta-light px-4 py-3 flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
              <Bot className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white font-bold text-sm">MkulimaBot</p>
              <p className="text-white/80 text-xs truncate flex items-center gap-1">
                {isSpeaking && <span className="w-2 h-2 bg-info rounded-full animate-pulse inline-block"/>}
                {isListening ? ui.listenIcon : 'Your AI farming assistant'}
              </p>
            </div>

            {/* Selected Language indicator */}
            <div className="bg-white/20 text-white text-[10px] font-medium px-2 py-1 rounded-md">
              {currentLang.label}
            </div>

            {/* TTS Toggle */}
            <button
              onClick={() => {
                setTtsEnabled(!ttsEnabled);
                if (ttsEnabled) window.speechSynthesis?.cancel();
              }}
              className="p-1.5 bg-white/20 hover:bg-white/30 rounded-lg transition-colors"
              title={ttsEnabled ? 'Mute voice' : 'Enable voice'}
            >
              {ttsEnabled ? <Volume2 className="w-4 h-4 text-white" /> : <VolumeX className="w-4 h-4 text-white" />}
            </button>
          </div>

          {/* API Key Warning */}
          {apiKeyMissing && (
            <div className="bg-amber/10 border-b border-amber/20 px-4 py-2 text-xs text-amber-dark">
              Create <code className="bg-amber/20 px-1 rounded">frontend/.env</code> with your{' '}
              <code className="bg-amber/20 px-1 rounded">VITE_GEMINI_API_KEY</code>
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 scroll-smooth">
            {messages.map((msg, i) => (
              <div key={i} className={`flex gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {msg.role === 'model' && (
                  <div className="w-7 h-7 bg-terracotta/10 rounded-full flex-shrink-0 flex items-center justify-center mt-0.5">
                    <Bot className="w-4 h-4 text-terracotta" />
                  </div>
                )}
                <div
                  className={`max-w-[78%] px-3 py-2.5 rounded-2xl text-sm leading-relaxed relative group ${
                    msg.role === 'user'
                      ? 'bg-terracotta text-white rounded-tr-sm'
                      : 'bg-offwhite border border-border text-dark rounded-tl-sm'
                  }`}
                >
                  {msg.text}
                  {msg.role === 'model' && (
                    <button 
                      onClick={() => speak(msg.text, selectedLang)}
                      className="absolute -right-9 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-white border border-border text-terracotta opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:bg-offwhite"
                      title="Play message"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                {msg.role === 'user' && (
                  <div className="w-7 h-7 bg-terracotta rounded-full flex-shrink-0 flex items-center justify-center mt-0.5">
                    <User className="w-4 h-4 text-white" />
                  </div>
                )}
              </div>
            ))}

            {/* Live transcript while speaking */}
            {transcript && (
              <div className="flex justify-end gap-2">
                <div className="max-w-[78%] px-3 py-2.5 rounded-2xl rounded-tr-sm text-sm bg-terracotta/10 text-terracotta-dark border-2 border-dashed border-terracotta/30 italic">
                  {transcript}
                </div>
              </div>
            )}

            {/* Loading indicator */}
            {isLoading && (
              <div className="flex gap-2 justify-start">
                <div className="w-7 h-7 bg-terracotta/10 rounded-full flex-shrink-0 flex items-center justify-center">
                  <Bot className="w-4 h-4 text-terracotta" />
                </div>
                <div className="bg-offwhite border border-border rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 text-terracotta animate-spin" />
                  <span className="text-xs text-muted">{ui.loading}</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Voice Recording Bar */}
          {isListening && (
            <div className="mx-4 mb-2 bg-danger/5 border border-danger/20 rounded-xl px-4 py-2 flex items-center gap-3">
              <div className="flex gap-0.5 items-center h-6">
                {[...Array(5)].map((_, i) => (
                  <div
                    key={i}
                    className="w-1 rounded-full bg-danger"
                    style={{
                      height: `${Math.random() * 16 + 8}px`,
                      animation: `waveBar 0.6s ease-in-out ${i * 0.1}s infinite alternate`,
                    }}
                  />
                ))}
              </div>
              <span className="text-xs text-danger font-medium flex-1">{ui.listening}</span>
              <button onClick={toggleListening} className="text-xs text-danger font-medium hover:text-danger-dark">
                {ui.stop}
              </button>
            </div>
          )}

          {/* Input Bar */}
          <div className="px-3 pb-3 pt-1">
            <div className="flex items-center gap-2 bg-offwhite border border-border rounded-2xl px-3 py-2">
              <input
                ref={inputRef}
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage(inputText)}
                placeholder={isListening ? ui.listening : ui.placeholder}
                className="flex-1 bg-transparent text-sm text-dark placeholder-muted outline-none"
                disabled={isListening || isLoading}
              />

              {/* Send / Mic */}
              {inputText.trim() ? (
                <button
                  onClick={() => sendMessage(inputText)}
                  disabled={isLoading}
                  className="w-8 h-8 bg-terracotta hover:bg-terracotta-dark rounded-xl flex items-center justify-center transition-colors disabled:opacity-50"
                >
                  <Send className="w-4 h-4 text-white" />
                </button>
              ) : (
                <button
                  onClick={toggleListening}
                  className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all ${
                    isListening
                      ? 'bg-danger hover:bg-danger-dark animate-pulse'
                      : pulseAnim
                      ? 'bg-terracotta animate-pulse'
                      : 'bg-terracotta hover:bg-terracotta-dark'
                  }`}
                  title={isListening ? ui.stop : 'Start voice input'}
                >
                  {isListening ? (
                    <MicOff className="w-4 h-4 text-white" />
                  ) : (
                    <Mic className="w-4 h-4 text-white" />
                  )}
                </button>
              )}
            </div>
            <p className="text-[10px] text-muted text-center mt-1.5">
              {ui.subtext}
            </p>
          </div>
        </div>
      )}

      {/* Inline styles for animations */}
      <style>{`
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes waveBar {
          from { transform: scaleY(0.4); }
          to { transform: scaleY(1); }
        }
        @keyframes bounce-slow {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-4px); }
        }
        .animate-bounce-slow {
          animation: bounce-slow 2s ease-in-out infinite;
        }
      `}</style>
    </>
  );
}