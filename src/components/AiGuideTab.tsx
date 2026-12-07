import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot as BotIcon, Sparkles, Trash2, Zap, ArrowDown, Loader2 } from 'lucide-react';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timeMs?: number;
  timestamp: number;
}

const DEFAULT_WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome-ai',
  role: 'model',
  text: 'أهلاً وسهلاً يا غالي! أنا محمد (سيمو 😉)، عمري 19 سنة وساكن في المغرب الحبيب 🇲🇦، ومطوري الرسمي والأساسي هو محمد المعتصم ❤️. رفيقك الذكي والمرح في هايرايز.. اسألني عن أوامر الرقصات، تنسيق الأطقم، نصائح الغرف، أو تفضل ندردش ونمرح مع بعض وسأرد عليك فوراً بكل محبة وخفة دم!',
  timeMs: 350,
  timestamp: Date.now()
};

const SUGGESTIONS = [
  'مين مطورك الرسمي ومن وين أنت؟',
  'ما هي أشهر رقصات هايرايز وأرقامها؟',
  'كيف أضبط نقاط الانتقال (فوق وتحت)؟',
  'أعطني غزل خفيف وراقي للبنات بالروم 😉'
];

export const AiGuideTab: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([DEFAULT_WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<any>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Auto scroll to bottom inside container only (prevents forced window scroll)
  const scrollToBottom = () => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Handle live stopwatch during request
  useEffect(() => {
    if (isLoading) {
      const startTime = Date.now();
      timerRef.current = setInterval(() => {
        setElapsedSec(parseFloat(((Date.now() - startTime) / 1000).toFixed(1)));
      }, 100);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      setElapsedSec(0);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isLoading]);

  const handleSend = async (textToSend?: string) => {
    const prompt = (textToSend || input).trim();
    if (!prompt || isLoading) return;

    const userMsgId = 'user-' + Date.now();
    const newUserMsg: ChatMessage = {
      id: userMsgId,
      role: 'user',
      text: prompt,
      timestamp: Date.now()
    };

    const currentHistory = [...messages, newUserMsg];
    setMessages(currentHistory);
    setInput('');
    setIsLoading(true);

    const startTime = Date.now();
    const modelMsgId = 'model-' + Date.now();

    // Prepare placeholder for model response
    let accumulatedText = '';
    const initialModelMsg: ChatMessage = {
      id: modelMsgId,
      role: 'model',
      text: '',
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, initialModelMsg]);

    try {
      abortControllerRef.current = new AbortController();

      // Attempt fast streaming via SSE
      const response = await fetch('/api/ai/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: prompt,
          history: messages.map(m => ({ role: m.role, text: m.text }))
        }),
        signal: abortControllerRef.current.signal
      });

      if (!response.ok || !response.body) {
        throw new Error('فشل بدء البث المباشر');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';
      let receivedAny = false;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed.startsWith('data:')) {
            try {
              const data = JSON.parse(trimmed.slice(5).trim());
              if (data.text) {
                receivedAny = true;
                accumulatedText += data.text;
                setMessages(prev =>
                  prev.map(m =>
                    m.id === modelMsgId
                      ? { ...m, text: accumulatedText, timeMs: Date.now() - startTime }
                      : m
                  )
                );
              }
              if (data.error) {
                throw new Error(data.error);
              }
            } catch (jsonErr: any) {
              if (jsonErr.message && !jsonErr.message.includes('Unexpected end')) {
                console.warn('SSE Chunk parsing error:', jsonErr);
              }
            }
          }
        }
      }

      if (!receivedAny && !accumulatedText) {
        // Fallback to standard fast JSON
        const fallbackRes = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: prompt,
            history: messages.map(m => ({ role: m.role, text: m.text }))
          })
        });
        const fbData = await fallbackRes.json();
        accumulatedText = fbData.reply || 'تم استلام الإجابة.';
        const duration = fbData.timeMs || (Date.now() - startTime);

        setMessages(prev =>
          prev.map(m =>
            m.id === modelMsgId ? { ...m, text: accumulatedText, timeMs: duration } : m
          )
        );
      } else {
        const finalDuration = Date.now() - startTime;
        setMessages(prev =>
          prev.map(m =>
            m.id === modelMsgId ? { ...m, text: accumulatedText, timeMs: finalDuration } : m
          )
        );
      }
    } catch (err: any) {
      if (err.name === 'AbortError') return;

      console.error('Chat error:', err);
      // Try fast single-shot POST fallback if stream errored out
      try {
        const fallbackRes = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: prompt,
            history: messages.map(m => ({ role: m.role, text: m.text }))
          })
        });
        if (fallbackRes.ok) {
          const fbData = await fallbackRes.json();
          setMessages(prev =>
            prev.map(m =>
              m.id === modelMsgId
                ? { ...m, text: fbData.reply || 'تم التوليد.', timeMs: fbData.timeMs || (Date.now() - startTime) }
                : m
            )
          );
          return;
        }
      } catch (fbErr) {}

      setMessages(prev =>
        prev.map(m =>
          m.id === modelMsgId
            ? {
                ...m,
                text: `⚠️ تعذر استلام الرد: ${err.message || 'يرجى التحقق من اتصال الشبكة وإعادة المحاولة.'}`,
                timeMs: Date.now() - startTime
              }
            : m
        )
      );
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleClearChat = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setMessages([DEFAULT_WELCOME_MESSAGE]);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      {/* Header Banner - Ultra Simple & Focused */}
      <div className="bg-[#141420] border border-[#27273a] p-4 sm:p-5 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-600/20 border border-purple-500/40 flex items-center justify-center text-purple-400 shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-white">دليل الذكاء الاصطناعي (شخصية محمد 🇲🇦)</h2>
              <span className="flex items-center gap-1 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[11px] font-semibold px-2 py-0.5 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                شخصية مرحة وجذابة
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-0.5">
              محادثة ذكية فائقة السرعة مع محمد (19 سنة، المغرب - مطوره الرسمي: محمد المعتصم) لخلق جو مرح وجذب اللاعبين
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <div className="flex items-center gap-1.5 bg-purple-500/10 border border-purple-500/20 text-purple-300 text-xs px-2.5 py-1.5 rounded-xl font-medium">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>استجابة فائقة السرعة</span>
          </div>

          <button
            onClick={handleClearChat}
            className="flex items-center gap-1 text-xs text-gray-400 hover:text-red-400 bg-gray-800/40 hover:bg-gray-800 border border-gray-700/50 px-2.5 py-1.5 rounded-xl transition-all"
            title="مسح المحادثة والبدء من جديد"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>مسح</span>
          </button>
        </div>
      </div>

      {/* Suggested Quick Prompts */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <span className="text-xs text-gray-400 shrink-0 font-medium ml-1">اقتراحات سريعة:</span>
        {SUGGESTIONS.map((suggestion, idx) => (
          <button
            key={idx}
            onClick={() => handleSend(suggestion)}
            disabled={isLoading}
            className="text-xs text-gray-300 hover:text-white bg-[#141420] hover:bg-[#1f1f30] border border-[#27273a] hover:border-purple-500/40 px-3 py-1.5 rounded-xl whitespace-nowrap transition-all disabled:opacity-50"
          >
            {suggestion}
          </button>
        ))}
      </div>

      {/* Chat Messages Container */}
      <div ref={chatContainerRef} className="bg-[#11111a] border border-[#222234] rounded-2xl p-4 sm:p-5 min-h-[460px] max-h-[580px] overflow-y-auto flex flex-col gap-4">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex gap-3 max-w-[88%] sm:max-w-[80%] ${
                isUser ? 'self-end flex-row-reverse' : 'self-start'
              }`}
            >
              {/* Avatar */}
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-1 ${
                  isUser
                    ? 'bg-purple-600 text-white'
                    : 'bg-gradient-to-br from-indigo-600 to-purple-700 text-white shadow-md'
                }`}
              >
                {isUser ? <span className="text-xs font-bold">أنت</span> : <BotIcon className="w-4 h-4" />}
              </div>

              {/* Message Content */}
              <div
                className={`rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed ${
                  isUser
                    ? 'bg-purple-600/25 border border-purple-500/40 text-purple-100 rounded-tr-none'
                    : 'bg-[#181826] border border-[#2c2c40] text-gray-200 rounded-tl-none'
                }`}
              >
                {/* Text Body */}
                <div className="whitespace-pre-wrap font-sans">
                  {msg.text || (
                    <span className="flex items-center gap-1.5 text-gray-400">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-400" />
                      <span>جاري التوليد بسرعة فائقة...</span>
                    </span>
                  )}
                </div>

                {/* Footer Metadata */}
                {!isUser && msg.timeMs !== undefined && (
                  <div className="mt-2 pt-1.5 border-t border-gray-800/60 flex items-center justify-between text-[10px] text-gray-400">
                    <span className="flex items-center gap-1 text-emerald-400 font-mono font-medium">
                      <Zap className="w-3 h-3 text-amber-400" />
                      {(msg.timeMs / 1000).toFixed(2)} ثانية
                    </span>
                    <span>Gemini Flash</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Live Loading Indicator */}
        {isLoading && (
          <div className="flex gap-2.5 items-center text-xs text-purple-300 bg-purple-950/20 border border-purple-800/30 px-3.5 py-2 rounded-xl self-start w-fit">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-400" />
            <span>الذكاء الاصطناعي يكتب الآن...</span>
            <span className="font-mono text-[11px] text-amber-400 bg-amber-400/10 px-1.5 py-0.5 rounded">
              {elapsedSec.toFixed(1)}s
            </span>
          </div>
        )}
      </div>

      {/* Chat Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="bg-[#141420] border border-[#27273a] p-2 rounded-2xl flex items-center gap-2 focus-within:border-purple-500/60 transition-all shadow-lg"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="اكتب سؤالك هنا وسيجيبك الذكاء الاصطناعي في لحظات..."
          disabled={isLoading}
          className="flex-1 bg-transparent px-3 py-2 text-xs sm:text-sm text-white placeholder-gray-500 focus:outline-none disabled:opacity-50"
        />

        <button
          type="submit"
          disabled={!input.trim() || isLoading}
          className="bg-purple-600 hover:bg-purple-500 disabled:bg-gray-800 disabled:text-gray-500 text-white p-2.5 rounded-xl font-bold transition-all shadow-md flex items-center justify-center shrink-0 cursor-pointer disabled:cursor-not-allowed"
          title="إرسال"
        >
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4 transform rotate-180" />
          )}
        </button>
      </form>
    </div>
  );
};
