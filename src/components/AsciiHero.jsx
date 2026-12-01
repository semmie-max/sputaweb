import { useEffect, useRef, useState } from "react";

const WORD = "Ahaaaa";
const RAMP = " .-:+=T*F34%R#@";
const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const RADIUS = 140;
const APP_URL = "https://semmie-max.github.io/sPuta";

export default function AsciiHero() {
  const canvasRef = useRef(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const mouse = { x: -9999, y: -9999 };
    let parts = [];
    let acc = null;
    let cols = 0;
    let rows = 0;
    let cell = 8;
    let expected = 1;
    let raf;
    let cancelled = false;
let blips = [];

    function build() {
      const dpr = window.devicePixelRatio || 1;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cols = w < 700 ? 64 : w < 1200 ? 110 : 220;
      cell = w / cols;
      rows = Math.ceil(h / cell);
      acc = new Float32Array(cols * rows);

      const off = document.createElement("canvas");
      off.width = w;
      off.height = h;
      const octx = off.getContext("2d");
      octx.font = `900 100px "Unbounded", sans-serif`;
      const measured = octx.measureText(WORD).width;
      const maxW = w * (w < 700 ? 0.94 : 0.78);
      const fontSize = Math.min((100 * maxW) / measured, h * 0.3);
      octx.fillStyle = "#fff";
      octx.font = `900 ${fontSize}px "Unbounded", sans-serif`;
      octx.textAlign = "center";
      octx.textBaseline = "middle";
      octx.fillText(WORD, w / 2, h / 2);
      const data = octx.getImageData(0, 0, w, h).data;

      const step = Math.max(2, Math.round(cell / 2.2));
      expected = (cell / step) * (cell / step);
      parts = [];
      for (let y = 0; y < h; y += step) {
        for (let x = 0; x < w; x += step) {
          if (data[(y * w + x) * 4 + 3] > 128) {
            const hx = x + Math.random() * step;
            const hy = y + Math.random() * step;
            parts.push({ hx, hy, x: hx, y: hy, vx: 0, vy: 0 });
          }
        }
      }
    }

    function draw() {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const t = performance.now() / 1000;
      ctx.clearRect(0, 0, w, h);
      acc.fill(0);

      for (const p of parts) {
        const dx = p.x - mouse.x;
        const dy = p.y - mouse.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        if (dist < RADIUS) {
          const f = (RADIUS - dist) / RADIUS;
          p.vx += (dx / dist) * f * 3;
          p.vy += (dy / dist) * f * 3;
        }
        p.vx += (p.hx - p.x) * 0.05;
        p.vy += (p.hy - p.y) * 0.05;
        p.vx *= 0.85;
        p.vy *= 0.85;
        p.x += p.vx;
        p.y += p.vy;

        const cx = Math.floor(p.x / cell);
        const cy = Math.floor(p.y / cell);
        if (cx >= 0 && cx < cols && cy >= 0 && cy < rows) {
          acc[cy * cols + cx] += 1;
        }
      }

      ctx.fillStyle = "#fff";
      ctx.font = `bold ${cell * 1.2}px monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const last = RAMP.length - 1;

      for (let i = 0; i < acc.length; i++) {
        const v = acc[i];
        if (v === 0) continue;
        const col = i % cols;
        const row = Math.floor(i / cols);
        const b = Math.min(1, v / expected);
        const shimmer = 0.85 + 0.15 * Math.sin(t * 1.2 + col * 0.3 + row * 0.5);
        const idx = Math.max(2, Math.round(b * shimmer * last));
        const fn = Math.sin(col * 12.9 + row * 78.2 + t * 6) * 43758.5;
        const fr = fn - Math.floor(fn);
        ctx.globalAlpha = 0.35 + 0.65 * b;
        ctx.fillText(
          CHARS[Math.floor(fr * CHARS.length)],
          col * cell + cell / 2,
          row * cell + cell / 2
        );
      }
      ctx.globalAlpha = 1;
            // random background blips
      if (blips.length < 30 && Math.random() < 0.15) {
        blips.push({
          col: Math.floor(Math.random() * cols),
          row: Math.floor(Math.random() * rows),
          bw: 1 + Math.floor(Math.random() * 5),
          bh: 1 + Math.floor(Math.random() * 3),
          born: t,
          life: 1.5 + Math.random() * 2.5,
          seed: Math.random() * 1000,
        });
      }
      blips = blips.filter((b) => t - b.born < b.life);
      for (const b of blips) {
        const age = (t - b.born) / b.life;
        ctx.globalAlpha = Math.sin(age * Math.PI) * 0.8;
        for (let j = 0; j < b.bh; j++) {
          for (let k = 0; k < b.bw; k++) {
            const n = Math.sin(b.seed + k * 12.9 + j * 78.2 + t * 6) * 43758.5;
            const r = n - Math.floor(n);
            if (r < 0.35) continue;
            const ch = RAMP[2 + Math.floor(r * (RAMP.length - 2))];
            ctx.fillText(
              ch,
              (b.col + k) * cell + cell / 2,
              (b.row + j) * cell + cell / 2
            );
          }
        }
      }
      ctx.globalAlpha = 1;

      raf = requestAnimationFrame(draw);
    }

    function onMove(e) {
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
    }

    function onTouch(e) {
      const t = e.touches[0];
      if (t) onMove(t);
    }

    function onLeave() {
      mouse.x = -9999;
      mouse.y = -9999;
    }

    Promise.all([
      document.fonts.load('900 100px "Unbounded"'),
      document.fonts.load('12px "Martian Mono"'),
    ]).then(() => {
      if (cancelled) return;
      build();
      draw();
    });

    window.addEventListener("mousemove", onMove);
    window.addEventListener("touchstart", onTouch, { passive: true });
    window.addEventListener("touchmove", onTouch, { passive: true });
    window.addEventListener("touchend", onLeave);
    let lastW = window.innerWidth;
function onResize() {
  if (window.innerWidth === lastW) return;
  lastW = window.innerWidth;
  build();
}
window.addEventListener("resize", onResize);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("touchstart", onTouch);
      window.removeEventListener("touchmove", onTouch);
      window.removeEventListener("touchend", onLeave);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  const label = "text-[11px] uppercase leading-4 tracking-wide";
  const logo = "text-2xl font-black normal-case tracking-tight font-['Unbounded']";
  const links = [
    { text: "Features", href: "#features" },
    { text: "How it works", href: "#how" },
    { text: "Explore", href: "#explore" },
    { text: "About", href: "#about" },
    { text: "Try sPutta", href: APP_URL },
  ];

  return (
    <section className="relative h-dvh w-full overflow-hidden bg-[#0a0a0a]">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      <header
        className={`absolute inset-x-0 top-0 z-40 grid grid-cols-2 items-center px-4 py-4 md:grid-cols-[1fr_auto_1fr] md:px-6 ${label}`}
      >
        {/* left: logo */}
        <a href="#" className={`${logo} justify-self-start`}>
          sPutta
        </a>

        {/* center: nav links (laptop) */}
        <nav className="hidden items-center gap-10 md:flex">
          <a href="#features" className="hover:underline">
            Features
          </a>
          <a href="#how" className="hover:underline">
            How it works
          </a>
          <a href="#explore" className="hover:underline">
            Explore
          </a>
          <a href="#about" className="hover:underline">
            About
          </a>
        </nav>

        {/* right: CTA (laptop) */}
        <a
          href={APP_URL}
          className="hidden justify-self-end rounded-full bg-white px-5 py-2 text-black transition hover:bg-white/80 md:block"
        >
          Try sPutta
        </a>

        {/* hamburger (mobile) */}
        <button
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          className="flex h-8 w-8 flex-col items-end justify-center gap-[6px] justify-self-end md:hidden"
        >
          <span className="block h-[2px] w-7 bg-white" />
          <span className="block h-[2px] w-5 bg-white" />
        </button>
      </header>

      <div
        className={`pointer-events-none absolute bottom-4 left-4 right-4 md:left-[58%] md:right-auto md:max-w-[36%] ${label}`}
      >
        Some things just need a better explanation. Turn confusing concepts into simple ideas, explore familiar examples and learn at your own pace. No pressure to think like everyone else, just a better way to make things click.
      </div>

      {/* mobile menu: slides up from the bottom */}
      <div
        aria-hidden={!open}
        className={`absolute inset-0 z-50 flex flex-col bg-black p-4 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] md:hidden ${label} ${
          open ? "translate-y-0" : "pointer-events-none translate-y-full"
        }`}
      >
        <div className="flex items-start justify-between">
          <span className={logo}>sPutta</span>
          <button
            onClick={() => setOpen(false)}
            aria-label="Close menu"
            className="pt-2 text-sm uppercase"
          >
            Close
          </button>
        </div>
        <nav className="mt-16 flex flex-col gap-6">
          {links.map((l) => (
            <a
              key={l.text}
              href={l.href}
              onClick={() => setOpen(false)}
              className="text-4xl uppercase"
            >
              {l.text}
            </a>
          ))}
        </nav>
      </div>
    </section>
  );
}