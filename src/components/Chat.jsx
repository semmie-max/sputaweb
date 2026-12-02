import { useEffect, useRef, useState } from "react";

/* ---------- EDIT THESE ---------- */
const QUESTION = "Solve 2x + 5 = 17";

/* t: "p" paragraph, "h" step title, "eq" equation line, "ans" final answer */
const REPLY = [
  { t: "p", x: "Think of this equation like a balance scale. Both sides must always weigh the same, so whatever we do to one side, we do to the other. Our job is to get x all alone." },
  { t: "h", x: "Step 1: Get rid of the 5" },
  { t: "p", x: "Right now, 5 is added to the 2x. To cancel an adding, we take away. So we take 5 from both sides." },
  { t: "eq", x: "2x + 5 − 5 = 17 − 5" },
  { t: "eq", x: "2x = 12" },
  { t: "h", x: "Step 2: Get rid of the 2" },
  { t: "p", x: "The 2 is multiplying x, which means 2 groups of x make 12. To cancel multiplying, we share equally. So we divide both sides by 2." },
  { t: "eq", x: "2x ÷ 2 = 12 ÷ 2" },
  { t: "eq", x: "x = 6" },
  { t: "h", x: "Quick check" },
  { t: "p", x: "Put 6 back in the first equation: 2 × 6 + 5 = 12 + 5 = 17. It matches, so we got it right." },
  { t: "ans", x: "Answer: x = 6" },
];

const TYPE_MS = 65; // time per typed letter
const WORD_MS = 45; // time per reply word
const EXPAND_MS = 850; // wait for the window to open before the dots show
const THINK_MS = 1300; // dots before the reply starts

/* Sound hooks: put your audio calls inside these later */
const playKey = () => {};
const playSend = () => {};
const playReply = () => {};
/* -------------------------------- */

const BLOCKS = REPLY.map((b) => ({ ...b, words: b.x.split(" ") }));
const TOTAL = BLOCKS.reduce((n, b) => n + b.words.length, 0);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ico = (p = {}) => ({
  width: 15,
  height: 15,
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  viewBox: "0 0 24 24",
  ...p,
});

function renderReply(shown) {
  let left = shown;
  return BLOCKS.map((b, i) => {
    if (left <= 0) return null;
    const n = Math.min(left, b.words.length);
    left -= n;
    const text = b.words.slice(0, n).join(" ");
    if (b.t === "h") return <h3 key={i}>{text}</h3>;
    if (b.t === "eq") return <div key={i} className="sp-eq">{text}</div>;
    if (b.t === "ans") return <p key={i} className="sp-ans">{text}</p>;
    return <p key={i}>{text}</p>;
  });
}

const CSS = `
.sp-sec{position:relative;z-index:10;min-height:100dvh;background:#0a0a0a;padding:40px 16px;display:flex;align-items:center;justify-content:center;
  border-top:1px solid rgba(255,255,255,.14);border-radius:32px 32px 0 0;box-shadow:0 -40px 80px rgba(0,0,0,.7)}
.sp-win{--bg:#0e0e0d;--surface:#161614;--surface2:#1e1e1b;--border:#2a2a26;--border2:#383834;--text:#e8e4d8;--muted:#6b6860;--faint:#3a3a36;--green:#a8cc5a;--green-dim:#2a3318;
  font-family:'Syne',sans-serif;font-size:14px;line-height:1.6;color:var(--text);
  width:100%;max-width:780px;display:flex;flex-direction:column;overflow:hidden;
  background:transparent;border:1px solid transparent;border-radius:22px;-webkit-font-smoothing:antialiased;
  transition:background .5s,border-color .5s,box-shadow .5s}
.sp-win *{box-sizing:border-box}
.sp-win.open{background:var(--bg);border-color:var(--border);box-shadow:0 30px 80px rgba(0,0,0,.6)}

.sp-body{height:0;opacity:0;overflow:hidden;display:flex;flex-direction:column;transition:height .8s cubic-bezier(.22,1,.36,1),opacity .5s .15s}
.sp-win.open .sp-body{height:min(56dvh,480px);opacity:1}

.sp-top{height:56px;flex-shrink:0;border-bottom:1px solid var(--border);background:var(--surface);display:flex;align-items:center;padding:0 18px;gap:12px}
.sp-logo{font-family:'Playfair Display',serif;font-size:20px;font-weight:700;color:var(--green);letter-spacing:-.5px;line-height:1;flex-shrink:0}
.sp-title{flex:1;min-width:0;padding-left:12px;border-left:1px solid var(--border2);font-family:'Playfair Display',serif;font-style:italic;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}

.sp-msgs{flex:1;min-height:0;overflow-y:auto;padding:26px 0 12px;scrollbar-width:none}
.sp-msgs::-webkit-scrollbar{display:none}
.sp-wrap{max-width:720px;margin:0 auto 22px;padding:0 20px;animation:sp-rise .22s cubic-bezier(.22,1,.36,1) both}
.sp-wrap.user{display:flex;justify-content:flex-end}
.sp-user{background:var(--surface2);border:1px solid var(--border2);border-radius:18px 18px 4px 18px;padding:12px 18px;max-width:72%;font-size:14.5px;line-height:1.65}
.sp-ai-head{display:flex;align-items:center;gap:10px;margin-bottom:10px}
.sp-badge{background:var(--green-dim);border:1px solid rgba(168,204,90,.22);color:var(--green);font-size:9.5px;font-weight:700;letter-spacing:1.8px;padding:3px 9px;border-radius:100px;text-transform:uppercase;flex-shrink:0}
.sp-line{flex:1;height:1px;background:var(--border)}
.sp-ai{font-size:14.5px;line-height:1.78}
.sp-ai p{margin:0 0 12px}
.sp-ai h3{font-family:'Playfair Display',serif;font-weight:700;font-size:15.5px;margin:16px 0 8px;color:#fff;line-height:1.25}
.sp-eq{display:block;width:fit-content;max-width:100%;background:var(--surface2);border:1px solid var(--border2);color:var(--green);padding:6px 12px;border-radius:8px;font-family:'Courier New',monospace;font-size:13.5px;margin:0 0 8px}
.sp-ai p.sp-ans{font-weight:600;color:#fff;border-left:3px solid var(--green);padding-left:14px;margin-top:6px}
.sp-timer{font-size:10.5px;color:var(--faint);margin-top:6px;animation:sp-rise .3s both}
.sp-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;animation:sp-rise .3s both}
.sp-act{border:1px solid var(--border2);color:var(--muted);border-radius:999px;padding:7px 16px;font-size:12px;font-weight:600}
.sp-act.g{border-color:rgba(168,204,90,.4);color:var(--green)}
.sp-dots{display:flex;align-items:center;gap:6px;padding:4px 0}
.sp-dot{width:8px;height:8px;border-radius:50%;background:var(--green);opacity:.3;animation:sp-pulse 1.3s infinite ease-in-out}
.sp-dot:nth-child(2){animation-delay:.2s}
.sp-dot:nth-child(3){animation-delay:.4s}

.sp-inbar{flex-shrink:0;padding:16px}
.sp-frame{display:flex;flex-direction:column;gap:10px;padding:14px 16px 12px;width:100%;background:var(--surface2);border:1.5px solid var(--border2);border-radius:22px;transition:border-color .18s,box-shadow .18s}
.sp-frame.focus{border-color:var(--green);box-shadow:0 0 0 3px rgba(168,204,90,.07)}
.sp-field{min-height:24px;font-size:15px;line-height:1.6;white-space:pre-wrap;word-break:break-word;padding:2px 0}
.sp-ph{color:var(--faint)}
.sp-caret{display:inline-block;width:2px;height:1.1em;background:var(--green);vertical-align:text-bottom;margin-left:1px;animation:sp-blink 1s steps(1) infinite}
.sp-row{display:flex;align-items:center;justify-content:space-between}
.sp-plus{width:30px;height:30px;border-radius:999px;display:flex;align-items:center;justify-content:center;color:var(--muted)}
.sp-right{display:flex;align-items:center;gap:6px}
.sp-pill{height:34px;padding:0 14px;border-radius:10px;border:1px solid var(--border2);color:var(--muted);font-size:12.5px;font-weight:600;display:flex;align-items:center}
.sp-mic{width:36px;height:36px;border-radius:10px;border:1px solid var(--border2);color:var(--muted);display:flex;align-items:center;justify-content:center}
.sp-send{width:32px;height:32px;border-radius:999px;background:var(--green);color:#0e0e0d;display:flex;align-items:center;justify-content:center;opacity:.3;transition:opacity .15s,transform .12s}
.sp-send.on{opacity:1}
.sp-send.press{transform:scale(.85)}

@keyframes sp-rise{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
@keyframes sp-pulse{0%,100%{opacity:.2;transform:scale(.85)}50%{opacity:1;transform:scale(1.15)}}
@keyframes sp-blink{0%,100%{opacity:1}50%{opacity:0}}

@media (max-width:520px){
  .sp-sec{padding:32px 12px;border-radius:24px 24px 0 0}
  .sp-win{border-radius:18px}
  .sp-win.open .sp-body{height:min(60dvh,460px)}
  .sp-top{padding:0 14px}
  .sp-title{font-size:14px}
  .sp-wrap{padding:0 14px}
  .sp-user{max-width:86%;font-size:14px}
  .sp-ai{font-size:14px}
  .sp-inbar{padding:10px}
  .sp-frame{padding:12px 12px 10px;border-radius:18px}
  .sp-field{font-size:14px}
  .sp-pill{padding:0 11px}
}
@media (max-width:380px){
  .sp-mic{display:none}
}
`;

export default function Chat() {
  const secRef = useRef(null);
  const msgsRef = useRef(null);
  const [typed, setTyped] = useState("");
  const [typing, setTyping] = useState(false);
  const [pressing, setPressing] = useState(false);
  const [sent, setSent] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [shown, setShown] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let run = 0;
    let started = false;

    function reset() {
      setTyped("");
      setTyping(false);
      setPressing(false);
      setSent(false);
      setThinking(false);
      setShown(0);
      setDone(false);
    }

    async function play(id) {
      const alive = () => id === run;
      reset();
      await wait(600);
      if (!alive()) return;

      setTyping(true);
      for (let i = 1; i <= QUESTION.length; i++) {
        setTyped(QUESTION.slice(0, i));
        playKey();
        await wait(TYPE_MS + Math.random() * 55);
        if (!alive()) return;
      }

      await wait(550);
      if (!alive()) return;
      setPressing(true);
      playSend();
      await wait(180);
      if (!alive()) return;
      setPressing(false);
      setTyping(false);
      setTyped("");
      setSent(true); // the window opens here

      await wait(EXPAND_MS);
      if (!alive()) return;
      setThinking(true);

      await wait(THINK_MS);
      if (!alive()) return;
      setThinking(false);
      playReply();

      for (let i = 1; i <= TOTAL; i++) {
        setShown(i);
        await wait(WORD_MS);
        if (!alive()) return;
      }
      setDone(true);
    }

    // starts when the section covers about 60% of the screen
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.intersectionRatio >= 0.6 && !started) {
          started = true;
          run++;
          play(run);
        } else if (e.intersectionRatio === 0 && started) {
          started = false;
          run++;
          reset();
        }
      },
      { threshold: [0, 0.6] }
    );
    io.observe(secRef.current);

    
    return () => {
      run++;
      io.disconnect();
    };
  }, []);

  useEffect(() => {
    const el = msgsRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [sent, thinking, shown, done]);

  return (
    <section ref={secRef} id="explore" className="sp-sec">
      <style>{CSS}</style>

      <div className={`sp-win ${sent ? "open" : ""}`}>
        {/* this part is hidden until the question is sent, then it opens */}
        <div className="sp-body">
          <div className="sp-top">
            <div className="sp-logo">sPutta</div>
            <div className="sp-title">{QUESTION}</div>
          </div>

          <div ref={msgsRef} className="sp-msgs">
            {sent && (
              <div className="sp-wrap user">
                <div className="sp-user">{QUESTION}</div>
              </div>
            )}

            {thinking && (
              <div className="sp-wrap">
                <div className="sp-dots">
                  <div className="sp-dot" /><div className="sp-dot" /><div className="sp-dot" />
                </div>
              </div>
            )}

            {shown > 0 && (
              <div className="sp-wrap">
                <div className="sp-ai-head">
                  <div className="sp-badge">Simple</div>
                  <div className="sp-line" />
                </div>
                <div className="sp-ai">{renderReply(shown)}</div>
                {done && (
                  <>
                    <div className="sp-timer">⏱ 3.9s</div>
                    <div className="sp-actions">
                      <div className="sp-act">Focus reading</div>
                      <div className="sp-act g">Check Understanding</div>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* input bar: always visible */}
        <div className="sp-inbar">
          <div className={`sp-frame ${typing ? "focus" : ""}`}>
            <div className="sp-field">
              {typed ? (
                <>
                  {typed}
                  {typing && <span className="sp-caret" />}
                </>
              ) : (
                <span className="sp-ph">
                  Ask anything, or type / for a skill, or attach a file...
                </span>
              )}
            </div>
            <div className="sp-row">
              <div className="sp-plus">
                <svg {...ico()}><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
              </div>
              <div className="sp-right">
                <div className="sp-pill">Enhance</div>
                <div className="sp-mic">
                  <svg {...ico({ width: 14, height: 14 })}>
                    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                    <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                    <line x1="12" y1="19" x2="12" y2="23" />
                    <line x1="8" y1="23" x2="16" y2="23" />
                  </svg>
                </div>
                <div className={`sp-send ${typed ? "on" : ""} ${pressing ? "press" : ""}`}>
                  <svg {...ico({ strokeWidth: 2.5 })}>
                    <line x1="22" y1="2" x2="11" y2="13" />
                    <polygon points="22 2 15 22 11 13 2 9 22 2" />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}