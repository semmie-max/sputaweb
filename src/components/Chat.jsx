import { useEffect, useRef, useState } from "react";
import AsciiBackground from "./AsciiBackground";

/* ---------- EDIT THESE ---------- */
const QUESTION = "Solve y'' + 4y' + 13y = 0, y(0) = 2, y'(0) = -1";

/* t: "p" paragraph, "h" step title, "eq" equation line, "ans" final answer */
const REPLY = [
  { t: "p", x: "This describes a spring that bounces but slowly loses energy, like a car's shock absorber. Here y is where the spring is, y′ is how fast it moves, and y″ is how fast that speed changes. We want a rule that tells us exactly where the spring is at any time x." },
  { t: "h", x: "Step 1: Guess the shape" },
  { t: "p", x: "Springs like this follow the shape e^(rx). Put that guess in and every term shares e^(rx), so we can cancel it and only r is left to find." },
  { t: "eq", x: "r² + 4r + 13 = 0" },
  { t: "h", x: "Step 2: Find r" },
  { t: "p", x: "Use the quadratic formula." },
  { t: "eq", x: "r = (−4 ± √(16 − 52)) / 2" },
  { t: "eq", x: "r = (−4 ± √−36) / 2" },
  { t: "eq", x: "r = −2 ± 3i" },
  { t: "p", x: "A square root of a negative number gives i, and that is the sign of bouncing. The −2 means the bounce fades away. The 3 means how fast it wiggles." },
  { t: "h", x: "Step 3: Write the general answer" },
  { t: "eq", x: "y = e^(−2x) (A cos 3x + B sin 3x)" },
  { t: "h", x: "Step 4: Use the starting facts" },
  { t: "p", x: "At x = 0, e⁰ = 1, cos 0 = 1 and sin 0 = 0. So y(0) = 2 gives A straight away." },
  { t: "eq", x: "A = 2" },
  { t: "p", x: "Now take the derivative of y and put in x = 0." },
  { t: "eq", x: "y′(0) = −2A + 3B = −1" },
  { t: "eq", x: "−4 + 3B = −1" },
  { t: "eq", x: "B = 1" },
  { t: "h", x: "Quick check" },
  { t: "p", x: "At x = 0 the answer gives 2 × 1 + 0 = 2, which matches y(0). The speed gives −4 + 3 = −1, which matches y′(0). Both starting facts fit, so we got it right." },
  { t: "ans", x: "Answer: y = e^(−2x) (2 cos 3x + sin 3x)" },
];

const BG_OPACITY = 0.75; // 1 = full strength, lower = quieter background
const SCROLL_VH = 400; // how much scrolling the whole animation takes (bigger = slower)

/* Where each moment happens, from 0 (top) to 1 (end of the scroll) */
const T = {
  typeEnd: 0.15, // question finished typing
  sendAt: 0.17, // send button pressed
  thinkAt: 0.19, // dots start
  replyAt: 0.26, // window opens, answer starts
  replyEnd: 0.92, // answer finished
};

/* Sounds (always on) */
let actx = null;
let master = null;

function unlockAudio() {
  // iPhone: let Web Audio play even when the silent switch is on (Safari 16.4+)
  try {
    if (navigator.audioSession) navigator.audioSession.type = "playback";
  } catch (e) {}

  if (!actx) {
    const A = window.AudioContext || window.webkitAudioContext;
    if (A) {
      actx = new A();
      const comp = actx.createDynamicsCompressor();
      master = actx.createGain();
      master.gain.value = 1.8; // overall loudness
      master.connect(comp);
      comp.connect(actx.destination);

      // play one silent sample inside the tap, which fully unlocks audio on iOS
      const src = actx.createBufferSource();
      src.buffer = actx.createBuffer(1, 1, 22050);
      src.connect(actx.destination);
      src.start(0);
    }
  }
  if (actx && actx.state !== "running") actx.resume();
}

function tone({ f = 800, f2, dur = 0.05, type = "square", vol = 0.05, delay = 0 }) {
  if (!actx || actx.state !== "running") return;
  const t = actx.currentTime + delay;
  const o = actx.createOscillator();
  const g = actx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(master || actx.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

const playSend = () => {
  tone({ f: 500, f2: 900, dur: 0.14, type: "sine", vol: 0.6 });
  tone({ f: 900, f2: 1400, dur: 0.14, type: "sine", vol: 0.5, delay: 0.08 });
};
const playReply = () => {
  tone({ f: 660, dur: 0.2, type: "sine", vol: 0.6 });
  tone({ f: 990, dur: 0.3, type: "sine", vol: 0.5, delay: 0.1 });
};
const playWord = () => tone({ f: 1800, dur: 0.03, type: "sine", vol: 0.25 });
/* -------------------------------- */

const BLOCKS = REPLY.map((b) => ({ ...b, words: b.x.split(" ") }));
const TOTAL = BLOCKS.reduce((n, b) => n + b.words.length, 0);
const QW = QUESTION.split(" ");
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

function derive(p) {
  const sent = p >= T.sendAt;
  const typedN = p > 0 ? Math.ceil(clamp(p / T.typeEnd) * QW.length) : 0;
  const open = p >= T.replyAt;
  return {
    typedN,
    sent,
    typed: sent ? "" : QW.slice(0, typedN).join(" "),
    typing: p > 0 && !sent,
    pressing: p >= T.sendAt && p < T.sendAt + 0.015,
    thinking: p >= T.thinkAt && p < T.replyAt,
    open,
    shown: open ? Math.ceil(clamp((p - T.replyAt) / (T.replyEnd - T.replyAt)) * TOTAL) : 0,
    done: p >= T.replyEnd,
  };
}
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
.sp-sec{position:relative;background:#0a0a0a}
.sp-stick{position:sticky;top:0;height:100dvh;overflow:hidden;padding:0 16px;display:flex;align-items:center;justify-content:center}
.sp-win{--bg:#0e0e0d;--surface:#161614;--surface2:#1e1e1b;--border:#2a2a26;--border2:#383834;--text:#e8e4d8;--muted:#6b6860;--faint:#3a3a36;--green:#a8cc5a;--green-dim:#2a3318;
  font-family:'Syne',sans-serif;font-size:14px;line-height:1.6;color:var(--text);
  width:100%;max-width:780px;display:flex;flex-direction:column;-webkit-font-smoothing:antialiased}
.sp-win *{box-sizing:border-box}
.sp-win{position:relative;z-index:1}
.sp-bg{position:absolute;inset:-24px;pointer-events:none;
  -webkit-mask-image:linear-gradient(to bottom,transparent,#000 14%,#000 86%,transparent);
  mask-image:linear-gradient(to bottom,transparent,#000 14%,#000 86%,transparent)}

.sp-body{height:0;opacity:0;overflow:hidden;display:flex;flex-direction:column;transition:height .8s cubic-bezier(.22,1,.36,1),opacity .5s .15s}
.sp-win.open .sp-body{height:min(56dvh,480px);opacity:1}


.sp-msgs{flex:1;min-height:0;overflow-y:auto;padding:26px 0 12px;scrollbar-width:none}
.sp-msgs::-webkit-scrollbar{display:none}
.sp-wrap{max-width:720px;margin:0 auto 22px;padding:0 20px;animation:sp-rise .22s cubic-bezier(.22,1,.36,1) both}
.sp-wrap.user{display:flex;justify-content:flex-end}
.sp-user{background:#262626;border:none;border-radius:20px;padding:12px 20px;max-width:72%;font-size:14.5px;line-height:1.65}
.sp-ai-head{display:flex;align-items:center;gap:10px;margin-bottom:10px}
.sp-badge{background:var(--green-dim);border:1px solid rgba(168,204,90,.22);color:var(--green);font-size:9.5px;font-weight:700;letter-spacing:1.8px;padding:3px 9px;border-radius:100px;text-transform:uppercase;flex-shrink:0}
.sp-line{flex:1;height:1px;background:var(--border)}
.sp-ai{font-size:14.5px;line-height:1.78;text-shadow:0 0 10px #0a0a0a,0 0 4px #0a0a0a}
.sp-ai p{margin:0 0 12px}
.sp-ai h3{font-family:'Playfair Display',serif;font-weight:700;font-size:15.5px;margin:16px 0 8px;color:#fff;line-height:1.25}
.sp-eq{display:block;width:fit-content;max-width:100%;background:var(--surface2);border:1px solid var(--border2);color:var(--green);padding:6px 12px;border-radius:8px;font-family:'Courier New',monospace;font-size:13.5px;margin:0 0 8px}
.sp-ai p.sp-ans{font-weight:600;color:#fff;border-left:3px solid var(--green);padding-left:14px;margin-top:6px}
.sp-timer{font-size:10.5px;color:var(--faint);margin-top:6px;animation:sp-rise .3s both}
.sp-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;animation:sp-rise .3s both}
.sp-act{border:1px solid var(--border2);color:var(--muted);border-radius:999px;padding:7px 16px;font-size:12px;font-weight:600}
.sp-act.g{border-color:rgba(168,204,90,.4);color:var(--green)}
.sp-dots{display:flex;align-items:center;gap:6px;height:24px}
.sp-dot{width:8px;height:8px;border-radius:50%;background:var(--green);opacity:.3;animation:sp-pulse 1.3s infinite ease-in-out}
.sp-dot:nth-child(2){animation-delay:.2s}
.sp-dot:nth-child(3){animation-delay:.4s}

.sp-inbar{flex-shrink:0;padding:16px}
.sp-frame{display:flex;flex-direction:column;gap:10px;padding:14px 16px 12px;width:100%;background:#1c1c1c;border:1px solid #2e2e2e;border-radius:22px;transition:border-color .18s,box-shadow .18s,padding .5s}
.sp-win:not(.open) .sp-frame{padding:26px 24px 20px;box-shadow:0 20px 60px rgba(0,0,0,.5)}
.sp-win:not(.open) .sp-field{min-height:64px;font-size:17px}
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

/* divider between the sections */
.sp-div{position:relative;height:56px;background:#0a0a0a}
.sp-div-in{position:absolute;left:24px;right:24px;top:0;bottom:0}
.sp-div svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.sp-div path{fill:none;stroke:#a8cc5a;stroke-width:2;stroke-linecap:round;vector-effect:non-scaling-stroke}
.sp-div-dot{position:absolute;width:12px;height:12px;margin-left:-6px;border-radius:50%;background:#a8cc5a;box-shadow:0 0 12px rgba(168,204,90,.7)}

@keyframes sp-rise{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
@keyframes sp-pulse{0%,100%{opacity:.2;transform:scale(.85)}50%{opacity:1;transform:scale(1.15)}}
@keyframes sp-blink{0%,100%{opacity:1}50%{opacity:0}}

@media (max-width:520px){
  .sp-stick{padding:0 12px}
  .sp-win{border-radius:18px}
  .sp-win.open .sp-body{height:min(60dvh,460px)}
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

/* Green line between the sections: wavy at first, it straightens out as you scroll
   down to the chat, and a little dot keeps running along it. */
function Divider() {
  const boxRef = useRef(null);
  const pathRef = useRef(null);
  const dotRef = useRef(null);

  useEffect(() => {
    let raf = 0;
    const MID = 28;
    const AMP = 14;

    const loop = (now) => {
      const box = boxRef.current;
      const path = pathRef.current;
      const dot = dotRef.current;
      if (box && path && dot) {
        const top = box.getBoundingClientRect().top;
        const amp = AMP * clamp(top / (window.innerHeight * 0.45));
        const ph = now / 600;
        const yAt = (x) => MID + amp * Math.sin(x * Math.PI * 6 + ph);

        let d = `M0,${yAt(0).toFixed(1)}`;
        for (let i = 1; i <= 80; i++) d += ` L${(i * 12.5).toFixed(1)},${yAt(i / 80).toFixed(1)}`;
        path.setAttribute("d", d);

        const x = (now / 5000) % 1;
        dot.style.left = `${x * 100}%`;
        dot.style.top = `${yAt(x) - 6}px`;
      }
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div ref={boxRef} className="sp-div" aria-hidden="true">
      <div className="sp-div-in">
        <svg viewBox="0 0 1000 56" preserveAspectRatio="none">
          <path ref={pathRef} d="M0,28 L1000,28" />
        </svg>
        <div ref={dotRef} className="sp-div-dot" />
      </div>
    </div>
  );
}

export default function Chat() {
  const secRef = useRef(null);
  const msgsRef = useRef(null);
  const winRef = useRef(null);
  const [p, setP] = useState(0); // scroll progress, 0 to 1
  const prev = useRef({ typedN: 0, sent: false, open: false, shown: 0 });

  // Browsers only allow sound after the first tap, click or key press.
  useEffect(() => {
    const evs = ["pointerdown", "click", "keydown", "touchend"];
    evs.forEach((e) => window.addEventListener(e, unlockAudio, { passive: true }));
    return () => evs.forEach((e) => window.removeEventListener(e, unlockAudio));
  }, []);

  // Scroll position -> progress (eased so it feels smooth).
  // It reads the position every frame, so it works whatever is scrolling
  // (the window, a wrapper div, or a smooth-scroll library).
  useEffect(() => {
    let raf = 0;
    let cur = 0;
    let last = -1;

    const loop = () => {
      const el = secRef.current;
      if (el) {
        const r = el.getBoundingClientRect();
        const vh = window.innerHeight;
        const start = vh * 0.45; // starts when the section top reaches 45% of the screen
        const target = clamp((start - r.top) / (r.height - vh + start));

        // Centered on screen once pinned. Before that, the box rests near the top of
        // the section so it peeks in under the paragraph, then glides to the middle.
        const w = winRef.current;
        if (w) {
          const k = clamp(r.top / (vh * 0.5));
          const centered = (vh - w.offsetHeight) / 2;
          w.style.transform = `translateY(${k * (16 - centered)}px)`;
        }
        cur += (target - cur) * 0.14;
        if (Math.abs(target - cur) < 0.0005) cur = target;
        if (cur !== last) {
          last = cur;
          setP(cur);
        }
      }
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const { typed, typing, pressing, thinking, open, shown, done, sent, typedN } = derive(p);

  // Sounds play whenever something changes, scrolling down or back up.
  // The question and the reply use the same typing sound.
  useEffect(() => {
    const q = prev.current;
    if (typedN !== q.typedN) playWord();
    if (sent !== q.sent) playSend();
    if (open !== q.open) playReply();
    if (Math.floor(shown / 3) !== Math.floor(q.shown / 3)) playWord();
    prev.current = { typedN, sent, open, shown };
  });

  useEffect(() => {
    const el = msgsRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [open, shown, done]);

  return (
    <>
    <style>{CSS}</style>
    <Divider />
    <section ref={secRef} id="explore" className="sp-sec" style={{ height: `${SCROLL_VH}dvh` }}>

      <div className="sp-stick">
      <div
        className="sp-bg"
        aria-hidden="true"
        style={{ opacity: BG_OPACITY }}
      >
        <AsciiBackground showWord={false} />
      </div>
      <div ref={winRef} className={`sp-win ${open ? "open" : ""}`}>
        {/* hidden until the answer starts, then it opens */}
        <div className="sp-body">
          <div ref={msgsRef} className="sp-msgs">
            {open && (
              <div className="sp-wrap user">
                <div className="sp-user">{QUESTION}</div>
              </div>
            )}

            {shown > 0 && (
              <div className="sp-wrap">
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
              ) : thinking ? (
                <div className="sp-dots">
                  <div className="sp-dot" /><div className="sp-dot" /><div className="sp-dot" />
                </div>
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
      </div>
    </section>
    </>
  );
}