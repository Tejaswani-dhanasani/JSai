import { useState, useRef, useEffect } from 'react';
import { MessageSquareText, X, Send, ExternalLink, Bot, Sparkles } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { sendChatMessage } from '../utils/api';

export default function ChatWidget() {
  const { lang, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([]);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading, open]);

  async function submitQuestion(text) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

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
          text:
            err.message ||
            'Unable to reach JanaSeva AI right now. Please try again later.',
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

  return (
    <div className="fixed bottom-4 right-4 z-50">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2.5 bg-[#0B3B6E] hover:bg-[#082B52] text-white font-bold px-4 py-3.5 rounded-full shadow-xl border-2 border-amber-400 transition-transform hover:scale-105 cursor-pointer"
          aria-label={t.chatTitle}
        >
          <MessageSquareText className="w-6 h-6 text-amber-300" />
          <span className="text-sm sm:text-base">{t.chatTitle}</span>
        </button>
      ) : (
        <div className="w-[calc(100vw-2rem)] sm:w-96 h-[540px] max-h-[82vh] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-[#0B3B6E] text-white px-4 py-3 flex items-center justify-between border-b-2 border-amber-500">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                <Bot className="w-5 h-5 text-amber-300" />
              </div>
              <div className="truncate">
                <div className="font-bold text-sm truncate">{t.chatTitle}</div>
                <div className="text-[11px] text-slate-200 truncate">{t.chatSubtitle}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
              aria-label="Close chat"
            >
              <X className="w-5 h-5" />
            </button>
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
                      className="text-left text-xs font-medium bg-white hover:bg-blue-50 text-[#0B3B6E] border border-blue-200 rounded-lg px-2.5 py-1.5 transition-colors cursor-pointer"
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
                      ? 'bg-[#0B3B6E] text-white'
                      : msg.isError
                      ? 'bg-rose-50 border border-rose-200 text-rose-800'
                      : 'bg-white border border-slate-200 text-slate-800 shadow-2xs'
                  }`}
                >
                  {msg.text}
                </div>

                {msg.role === 'assistant' && msg.officialLink && (
                  <a
                    href={msg.officialLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-bold text-[#0E7C66] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg px-2.5 py-1 transition-colors"
                  >
                    <span>{t.chatOfficialLink}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-500 px-2">
                <span className="w-2 h-2 rounded-full bg-[#0B3B6E] animate-bounce" />
                <span className="w-2 h-2 rounded-full bg-[#0B3B6E] animate-bounce [animation-delay:0.15s]" />
                <span className="w-2 h-2 rounded-full bg-[#0B3B6E] animate-bounce [animation-delay:0.3s]" />
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={handleFormSubmit}
            className="p-2.5 bg-white border-t border-slate-200 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t.chatPlaceholder}
              className="flex-1 text-sm px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-[#0B3B6E]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex items-center justify-center bg-[#0B3B6E] hover:bg-[#082B52] disabled:opacity-50 text-white p-2.5 rounded-lg transition-colors cursor-pointer"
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
