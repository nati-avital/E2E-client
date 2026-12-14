import { useEffect, useRef, useState } from "react";
import { coachFallback, coachPrompts, coachReplies } from "../data";
import { SendIcon, SparkIcon } from "../components/Icons";

interface Message {
  from: "coach" | "me";
  text: string;
}

const intro: Message = {
  from: "coach",
  text: "היי נועה! אני המאמן שלך. אני רואה את האימונים, השינה והדופק מהשעון, ויכול לשנות את התוכנית בשיחה. במה לעזור?",
};

export default function Coach() {
  const [messages, setMessages] = useState<Message[]>([intro]);
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, typing]);

  const send = (text: string) => {
    const clean = text.trim();
    if (!clean || typing) return;
    setMessages((m) => [...m, { from: "me", text: clean }]);
    setDraft("");
    setTyping(true);
    window.setTimeout(() => {
      setMessages((m) => [...m, { from: "coach", text: coachReplies[clean] ?? coachFallback }]);
      setTyping(false);
    }, 900);
  };

  return (
    <div className="screen-inner coach">
      <header className="screen-header">
        <h1 className="screen-title">מאמן AI</h1>
        <span className="pill">
          <SparkIcon size={14} /> Premium
        </span>
      </header>

      <div className="messages" aria-live="polite" ref={listRef}>
        {messages.map((m, i) => (
          <div key={i} className={`bubble bubble-${m.from}`}>
            {m.text}
          </div>
        ))}
        {typing && (
          <div className="bubble bubble-coach typing" aria-label="המאמן מקליד">
            <span />
            <span />
            <span />
          </div>
        )}
      </div>

      <div className="composer-area">
        <div className="quick-prompts">
          {coachPrompts.map((p) => (
            <button key={p} className="chip chip-btn" onClick={() => send(p)}>
              {p}
            </button>
          ))}
        </div>
        <form
          className="composer"
          onSubmit={(e) => {
            e.preventDefault();
            send(draft);
          }}
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="כתבי למאמן…"
            aria-label="הודעה למאמן"
          />
          <button className="icon-btn send" type="submit" aria-label="שליחה">
            <SendIcon size={18} className="flip" />
          </button>
        </form>
        <p className="disclaimer">המאמן אינו מחליף ייעוץ רפואי. בכאב או בסחרחורת – עוצרים ופונים לאיש מקצוע.</p>
      </div>
    </div>
  );
}
