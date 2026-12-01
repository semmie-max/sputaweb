import { useEffect, useRef, useState } from "react";

const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
function Glitch({ text, className = "" }) {
  const ref = useRef(null);
  const [out, setOut] = useState(text);
  const [on, setOn] = useState(false);

  useEffect(() => {
    let timer;
    function run() {
      let frame = 0;
      const total = 22;
      setOn(true);
      clearInterval(timer);
      timer = setInterval(() => {
        frame++;
        const reveal = (frame / total) * text.length;
        setOut(
          text
            .split("")
            .map((ch, i) => {
              if (ch === " ") return " ";
              if (i < reveal) return ch;
              return CHARS[Math.floor(Math.random() * CHARS.length)];
            })
            .join("")
        );
        if (frame >= total) {
          clearInterval(timer);
          setOut(text);
          setOn(false);
        }
      }, 45);
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) run();
      },
      { threshold: 0.4 }
    );
    io.observe(ref.current);
    return () => {
      io.disconnect();
      clearInterval(timer);
    };
  }, [text]);

  return (
    <span ref={ref} className={`inline-block ${className} ${on ? "glitching" : ""}`}>
      {out}
    </span>
  );
}

/* ---------- EDIT THESE ---------- */
const LINE_1_LEFT = "A SMARTER";
const LINE_1_RIGHT = "WAY";
const LINE_2 = "TO UNDERSTAND";
const TAG = "AI EXPLAINER";

/* Image frames. x, y, w, h are % of the collage area.
   Put your image path in src (e.g. "/img/1.jpg").
   Boxes are the tracking squares: x, y, w, h are % of that frame. */
const FRAMES = [
  { src: "", x: 10, y: 8, w: 13, h: 16, dim: true, boxes: [] },
  { src: "", x: 50, y: 4, w: 14, h: 26, dim: true, boxes: [{ n: "92", x: 80, y: 78, w: 12, h: 10 }] },
  { src: "", x: 0, y: 62, w: 12, h: 45, boxes: [{ n: "70", x: 12, y: 20, w: 10, h: 10 }, { n: "76", x: 55, y: 10, w: 30, h: 12 }, { n: "75", x: 40, y: 38, w: 12, h: 14 }] },
  { src: "", x: 12, y: 66, w: 11, h: 40, boxes: [{ n: "69", x: 50, y: 70, w: 20, h: 10 }] },
  { src: "", x: 26, y: 33, w: 26, h: 75, boxes: [{ n: "50", x: 18, y: 5, w: 30, h: 14 }, { n: "53", x: 52, y: 10, w: 28, h: 18 }, { n: "54", x: 72, y: 12, w: 8, h: 6 }, { n: "51", x: 20, y: 33, w: 30, h: 32 }, { n: "52", x: 60, y: 38, w: 38, h: 30 }] },
  { src: "", x: 65, y: 44, w: 18, h: 70, boxes: [{ n: "36", x: 12, y: 8, w: 18, h: 14 }, { n: "35", x: 48, y: 4, w: 24, h: 24 }, { n: "37", x: 48, y: 72, w: 36, h: 24 }] },
  { src: "", x: 86, y: 70, w: 14, h: 40, boxes: [{ n: "28", x: 25, y: 12, w: 14, h: 10 }] },
];

/* Thin lines between points. [x1, y1, x2, y2] in % of the collage area */
const LINES = [
  [42, 40, 61, 58],
  [60, 58, 78, 52],
  [34, 62, 52, 78],
  [58, 60, 74, 66],
  [78, 52, 92, 74],
  [26, 80, 40, 66],
];
/* -------------------------------- */

export default function Showcase() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const c = canvasRef.current;
    const ctx = c.getContext("2d");
    const cell = 9;
    let blips = [];
    let raf;

    function size() {
      const dpr = window.devicePixelRatio || 1;
      c.width = c.clientWidth * dpr;
      c.height = c.clientHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    size();

    function draw() {
      const w = c.clientWidth;
      const h = c.clientHeight;
      const t = performance.now() / 1000;
      const tick = Math.floor(t * 10);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#fff";
      ctx.font = `${cell + 1}px "Martian Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      if (blips.length < 26 && Math.random() < 0.12) {
        blips.push({
          x: Math.floor((Math.random() * w) / cell),
          y: Math.floor((Math.random() * h) / cell),
          bw: 1 + Math.floor(Math.random() * 4),
          bh: 1 + Math.floor(Math.random() * 4),
          born: t,
          life: 1.2 + Math.random() * 2.4,
          seed: Math.random() * 1000,
        });
      }
      blips = blips.filter((b) => t - b.born < b.life);

      for (const b of blips) {
        const age = (t - b.born) / b.life;
        ctx.globalAlpha = Math.sin(age * Math.PI) * 0.9;
        for (let j = 0; j < b.bh; j++) {
          for (let k = 0; k < b.bw; k++) {
            const n = Math.sin(b.seed + k * 12.9 + j * 78.2 + tick * 17.1) * 43758.5;
            const r = n - Math.floor(n);
            if (r < 0.4) continue;
            ctx.fillText(
              CHARS[Math.floor(r * CHARS.length)],
              (b.x + k) * cell + cell / 2,
              (b.y + j) * cell + cell / 2
            );
          }
        }
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    }
    draw();

    window.addEventListener("resize", size);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", size);
    };
  }, []);

  const headline =
    "font-['Unbounded'] font-black uppercase leading-[0.95] tracking-tight text-[clamp(1.6rem,6.6vw,7rem)]";

  return (
    <section
      id="features"
      className="relative min-h-dvh w-full overflow-hidden bg-[#141414] text-white"
      style={{
        backgroundImage:
          "linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)",
        backgroundSize: "6px 6px",
      }}
    >
      {/* headline */}
      <div className="relative z-10 px-4 pt-16 md:px-0 md:pt-14">
        <div className={`flex justify-between ${headline}`}>
          <Glitch text={LINE_1_LEFT} />
          <Glitch text={LINE_1_RIGHT} />
        </div>
        <div className={headline}>
          <Glitch text={LINE_2} />
        </div>
      </div>

      <div className="absolute right-4 top-[34%] z-10 font-['Martian_Mono'] text-[11px] uppercase tracking-wide md:right-4">
        {TAG}
      </div>

      {/* collage */}
      <div className="absolute inset-x-0 bottom-0 top-[30%]">
        {FRAMES.map((f, i) => (
          <div
            key={i}
            className={`absolute ${i < 2 ? "hidden md:block" : ""}`}
            style={{ left: `${f.x}%`, top: `${f.y}%`, width: `${f.w}%`, height: `${f.h}%` }}
          >
            {f.src ? (
              <img
                src={f.src}
                alt=""
                className={`h-full w-full object-cover ${f.dim ? "opacity-30" : ""}`}
              />
            ) : (
              <div
                className={`flex h-full w-full items-center justify-center bg-neutral-700 font-['Martian_Mono'] text-[10px] text-white/40 ${
                  f.dim ? "opacity-30" : ""
                }`}
              >
                IMG {i + 1}
              </div>
            )}

            {f.boxes.map((b) => (
              <div
                key={b.n}
                className="absolute border border-white/90"
                style={{ left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%` }}
              >
                <span className="absolute -top-3 left-0 font-['Martian_Mono'] text-[9px] leading-none">
                  {b.n}
                </span>
              </div>
            ))}
          </div>
        ))}

        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          {LINES.map(([x1, y1, x2, y2], i) => (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="rgba(255,255,255,0.7)"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
      </div>

      {/* flickering glyphs on top of everything */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 z-20 h-full w-full"
      />
    </section>
  );
}