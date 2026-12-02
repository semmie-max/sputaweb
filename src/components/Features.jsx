import { useEffect, useRef, useState } from "react";
import AsciiBackground from "./AsciiBackground";
import focusImg from "../assets/focus.png";
import contextImg from "../assets/context.png";
import multimodalImg from "../assets/multimodal.png";
import adaptiveImg from "../assets/adaptive.png";
import comprehensionImg from "../assets/adaptive.png";

/* ---------- EDIT THESE ---------- */
const HEADING = "THE MECHANICS OF MAKING SENSE.";

const ITEMS = [
  {
    title: "Focus Reading",
    text: "Make dense material easier to read, follow and focus on.",
    image: focusImg,
  },
  {
    title: "Contextual Explanations",
    text: "Break down complex concepts with relatable, everyday examples.",
    image: contextImg,
  },
  {
    title: "Multimodal Learning",
    text: "Upload PDFs, slides and images to explore and understand at your own pace.",
    image: multimodalImg,
  },
  {
    title: "Adaptive Explanations",
    text: "Customize how concepts are explained to match your learning preferences.",
    image: adaptiveImg,
  },
  {
    title: "Comprehension Checks",
    text: "Test your understanding, identify gaps and reinforce what you've learned.",
    image: adaptiveImg,
  },
];

const STEP_VH = 70; // how much scrolling each step takes (bigger = slower)
const SHOW_WORD = true; // false = only the small random characters, without the big word
/* -------------------------------- */

const N = ITEMS.length;
const SLIDE = "left .8s cubic-bezier(.22,1,.36,1)";

export default function Features() {
  const secRef = useRef(null);
  const [active, setActive] = useState(0);

  // Scroll position -> which step is showing
  useEffect(() => {
    let raf = 0;
    let last = -1;
    const loop = () => {
      const el = secRef.current;
      if (el) {
        const r = el.getBoundingClientRect();
        const span = r.height - window.innerHeight;
        const p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
        const i = Math.min(N - 1, Math.floor(p * N));
        if (i !== last) {
          last = i;
          setActive(i);
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Clicking a step scrolls the page to where that step lives
  function goTo(i) {
    const el = secRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const span = r.height - window.innerHeight;
    const desiredTop = -((i + 0.5) / N) * span;
    window.scrollBy({ top: r.top - desiredTop, behavior: "smooth" });
  }

  const flip = active % 2 === 1; // odd steps swap the sides

  return (
    <section
      ref={secRef}
      id="features"
      className="relative w-full bg-[#0a0a0a] text-white"
      style={{ height: `${100 + N * STEP_VH}dvh` }}
    >
      <div className="sticky top-0 flex h-dvh flex-col px-3 pb-6 pt-6 md:px-10 md:pb-10 md:pt-10">
        <div className="flex min-h-0 flex-1 flex-col border border-white/10">
          {/* heading */}
          <div className="border-b border-white/10 px-5 py-6 md:px-8 md:py-9">
            <h2 className="font-['Unbounded'] text-[clamp(1.25rem,3vw,2.5rem)] font-light leading-[1.1] tracking-tight">
              {HEADING}
            </h2>
          </div>

          <div className="relative flex min-h-0 flex-1 flex-col md:block">
            {/* list */}
            <ul
              className={`z-10 bg-[#0a0a0a] font-['Syne'] md:absolute md:inset-y-0 md:w-[38%] ${
                flip ? "md:border-l" : "md:border-r"
              } border-white/10`}
              style={{ left: flip ? "62%" : "0%", transition: SLIDE }}
            >
              {ITEMS.map((item, i) => {
                const on = i === active;
                return (
                  <li key={item.title} className="border-b border-white/10">
                    <button
                      type="button"
                      onClick={() => goTo(i)}
                      aria-pressed={on}
                      className={`block w-full px-5 py-3.5 text-left transition-colors duration-500 md:px-8 md:py-6 ${
                        on ? "text-white" : "text-white/35 hover:text-white/70"
                      }`}
                    >
                      <div className="flex items-baseline gap-4">
                        <span className="font-['Martian_Mono',monospace] text-[10px]">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span className="text-[15px] font-medium md:text-[17px]">
                          {item.title}
                        </span>
                      </div>

                      <div
                        className={`grid pl-[30px] transition-[grid-template-rows,opacity] duration-500 ease-out ${
                          on ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                        }`}
                      >
                        <p className="overflow-hidden text-[13px] leading-relaxed text-white/60 md:text-[14px]">
                          <span className="block pt-2">{item.text}</span>
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>

            {/* image on top of the hero background */}
            <div
              className="relative min-h-0 flex-1 overflow-hidden md:absolute md:inset-y-0 md:w-[62%] md:flex-none"
              style={{ left: flip ? "0%" : "38%", transition: SLIDE }}
            >
              <div className="pointer-events-none absolute inset-0" aria-hidden="true">
                <AsciiBackground showWord={SHOW_WORD} />
              </div>

              {ITEMS.map((item, i) => (
                <div
                  key={item.title}
                  className={`absolute bottom-0 left-4 right-0 top-4 transition-opacity duration-500 md:left-[60px] md:top-12 ${
                    i === active ? "opacity-100" : "pointer-events-none opacity-0"
                  }`}
                >
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.title}
                      className="h-full w-full rounded-tl-2xl border border-white/10 object-cover object-left-top"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center rounded-tl-2xl border border-white/10 bg-[#161614] text-[13px] text-white/40">
                      Image {i + 1} goes here
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}