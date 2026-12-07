import { useState, useRef, useEffect } from 'react';
import { MessageSquareText, X, Send, ExternalLink, Bot, Sparkles, Mic, MicOff, Volume2 } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { sendChatMessage } from '../utils/api';

export default function ChatWidget({ embedded = false }) {
  const { lang, t } = useLanguage();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([]);
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const bottomRef = useRef(null);
  const recognitionRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading, open]);

  useEffect(() => {
    setMessages([]);
    setInput('');
    setVoiceError('');
    stopVoiceInput();
    window.speechSynthesis?.cancel();
  }, [lang]);

  useEffect(() => () => {
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    if (recognition) {
      recognition.onend = null;
      recognition.onerror = null;
      try {
        recognition.stop();
      } catch (error) {
        console.error('Unable to stop voice input while closing the chat.', error);
      }
    }
    window.speechSynthesis?.cancel();
  }, []);

  function stopVoiceInput() {
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    setListening(false);
    if (!recognition) return;

    recognition.onend = null;
    recognition.onerror = null;
    try {
      recognition.stop();
    } catch (error) {
      console.error('Unable to stop voice input.', error);
      setVoiceError(t.chatVoiceError);
    }
  }

  function startVoiceInput() {
    if (listening) {
      stopVoiceInput();
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceError(t.chatVoiceUnsupported);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = lang === 'te' ? 'te-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0]?.transcript || '')
        .join(' ')
        .trim();
      if (transcript) {
        setInput((current) => [current.trim(), transcript].filter(Boolean).join(' '));
      }
      setVoiceError('');
    };
    recognition.onerror = (event) => {
      const permissionDenied = event.error === 'not-allowed' || event.error === 'service-not-allowed';
      if (!permissionDenied && event.error !== 'no-speech') {
        console.error('Voice recognition failed.', event.error);
      }
      setVoiceError(
        permissionDenied
          ? t.chatMicrophoneDenied
          : event.error === 'no-speech'
            ? t.chatNoSpeech
            : t.chatVoiceError
      );
      setListening(false);
      recognitionRef.current = null;
    };
    recognition.onend = () => {
      setListening(false);
      if (recognitionRef.current === recognition) recognitionRef.current = null;
    };

    recognitionRef.current = recognition;
    setVoiceError('');
    setListening(true);
    try {
      recognition.start();
    } catch (error) {
      console.error('Unable to start voice input.', error);
      recognitionRef.current = null;
      setListening(false);
      setVoiceError(t.chatVoiceError);
    }
  }

  function speakResponse(text) {
    if (!('speechSynthesis' in window) || typeof window.SpeechSynthesisUtterance !== 'function') {
      setVoiceError(t.chatSpeechUnsupported);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new window.SpeechSynthesisUtterance(text);
    utterance.lang = lang === 'te' ? 'te-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
    utterance.rate = 0.95;
    utterance.onerror = (event) => {
      if (event.error !== 'canceled' && event.error !== 'interrupted') {
        console.error('Speech output failed.', event.error);
        setVoiceError(t.chatSpeechError);
      }
    };
    setVoiceError('');
    window.speechSynthesis.speak(utterance);
  }

  async function submitQuestion(text) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    stopVoiceInput();
    window.speechSynthesis?.cancel();
    setVoiceError('');
    const userMsg = { role: 'user', text: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const data = await sendChatMessage({ message: trimmed, lang });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: data.answer,
          officialLink: data.officialLink,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: `${t.chatUnavailable}${err.status ? ` (${err.status})` : ''}`,
          officialLink: err.data?.officialLink || 'https://www.ap.gov.in/',
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    submitQuestion(input);
  }

  if (!embedded && location.pathname === '/assistant') return null;

  return (
    <div className={embedded ? 'w-full' : 'fixed bottom-4 right-4 z-50'}>
      {!open && !embedded ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2.5 rounded-full border border-[#159B83] bg-[#12345A] p-3 font-bold text-white shadow-xl transition-transform hover:scale-105 sm:px-4 sm:py-3.5"
          aria-label={t.chatButtonLabel}
        >
          <MessageSquareText className="h-6 w-6 text-[#7CDAC5]" />
          <span className="text-sm sm:text-base">{t.chatButtonLabel}</span>
        </button>
      ) : (
        <div className={`chat-window-enter flex flex-col overflow-hidden border border-slate-200 bg-white shadow-xl ${embedded ? 'portal-panel h-[min(68vh,680px)] min-h-[480px] w-full rounded-2xl' : 'h-[540px] max-h-[82vh] w-[calc(100vw-2rem)] rounded-2xl sm:w-96'}`}>
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[#159B83] bg-[#12345A] px-4 py-3 text-white">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                <Bot className="h-5 w-5 text-[#7CDAC5]" />
              </div>
              <div className="truncate">
                <div className="font-bold text-sm truncate">{t.chatTitle}</div>
                <div className="text-[11px] text-slate-200 truncate">{t.chatSubtitle}</div>
              </div>
            </div>
            {!embedded && <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
              aria-label={t.closeChat}
            >
              <X className="w-5 h-5" />
            </button>}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50">
            {/* Initial greeting */}
            <div className="bg-white border border-slate-200 rounded-xl p-3 text-sm text-slate-700 shadow-2xs">
              <p className="leading-relaxed">{t.chatWelcome}</p>
            </div>

            {/* Quick question buttons */}
            {messages.length === 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1 text-xs font-bold text-slate-500 uppercase tracking-wide px-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  <span>{t.quickQuestionsLabel}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {t.quickQuestions.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => submitQuestion(q)}
                      className="cursor-pointer rounded-lg border border-blue-200 bg-white px-2.5 py-1.5 text-left text-xs font-medium text-[#1769AA] transition-colors hover:bg-blue-50"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#1769AA] text-white'
                      : msg.isError
                      ? 'bg-rose-50 border border-rose-200 text-rose-800'
                      : 'bg-white border border-slate-200 text-slate-800 shadow-2xs'
                  }`}
                >
                    <p>{msg.text}</p>
                    {msg.role === 'assistant' && !msg.isError && (
                      <button
                        type="button"
                        onClick={() => speakResponse(msg.text)}
                        className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-[#1769AA] hover:text-[#12345A]"
                        aria-label={t.chatReadAloud}
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        {t.chatReadAloud}
                      </button>
                    )}
                </div>

                {msg.role === 'assistant' && msg.officialLink && (
                  <a
                    href={msg.officialLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-[#159B83] transition-colors hover:bg-emerald-100"
                  >
                    <span>{t.chatOfficialLink}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-500 px-2">
                <span className="h-2 w-2 animate-bounce rounded-full bg-[#1769AA]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-[#1769AA] [animation-delay:0.15s]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-[#1769AA] [animation-delay:0.3s]" />
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Input */}
          {voiceError && (
            <p role="status" className="border-t border-amber-100 bg-amber-50 px-3.5 py-2 text-xs text-amber-900">
              {voiceError}
            </p>
          )}
          <form
            onSubmit={handleFormSubmit}
            className="p-2.5 bg-white border-t border-slate-200 flex items-center gap-2"
          >
            <button
              type="button"
              onClick={listening ? stopVoiceInput : startVoiceInput}
              disabled={loading}
              title={t.chatVoicePrivacyNote}
              aria-label={listening ? t.chatStopListening : t.chatVoiceInput}
              className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition-colors disabled:opacity-50 ${
                listening
                  ? 'border-rose-200 bg-rose-50 text-rose-700'
                  : 'border-slate-200 bg-white text-[#1769AA] hover:bg-blue-50'
              }`}
            >
              {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t.chatPlaceholder}
              aria-label={t.chatPlaceholder}
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1769AA] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex items-center justify-center rounded-lg bg-[#1769AA] p-2.5 text-white transition-colors hover:bg-[#12345A] disabled:opacity-50"
              aria-label={t.chatSend}
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
