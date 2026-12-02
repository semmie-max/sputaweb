import { useEffect, useRef } from "react";

const GLYPHS = "4R@%#=+*-";
const BG = "#0a0a0a";
const CELL = 12;
const BAND = 0.05;

export default function Dissolve() {
  const marker = useRef(null);
  const canvas = useRef(null);

  useEffect(() => {
    const m = marker.current;
    const c = canvas.current;
    const ctx = c.getContext("2d");
    let cols = 0;
    let rows = 0;
    let w = 0;
    let h = 0;
    let rnd = new Float32Array(0);
    let raf;

    function size() {
      const dpr = window.devicePixelRatio || 1;
      w = window.innerWidth;
      h = window.innerHeight;
      c.width = w * dpr;
      c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / CELL);
      rows = Math.ceil(h / CELL);
      rnd = Float32Array.from({ length: cols * rows }, () => Math.random());
    }
    size();

    function draw() {
      ctx.clearRect(0, 0, w, h);

      const boundary = m.getBoundingClientRect().top;
      const q = (h - boundary) / h;

      if (q > 0 && q < 1) {
        const sigma = h * BAND;
        const front = -sigma * 3 + q * (h + sigma * 6);
        const tick = Math.floor(performance.now() / 90);

        ctx.font = `bold ${CELL}px "Martian Mono", monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        for (let row = 0; row < rows; row++) {
          const dd = row * CELL + CELL / 2 - front;
          const s = dd > 0 ? sigma * 0.6 : sigma * 1.4;
          const cover = 1.25 * Math.exp(-Math.pow(dd / s, 2));
          if (cover < 0.05) continue;

          for (let col = 0; col < cols; col++) {
            const v = rnd[row * cols + col];
            const x = col * CELL;
            const y = row * CELL;
            if (v < cover) {
              ctx.fillStyle = BG;
              ctx.fillRect(x, y, CELL + 1, CELL + 1);
            } else if (v < cover + 0.1) {
              ctx.fillStyle = "#fff";
              const g = GLYPHS[(Math.floor(v * 1000) + tick) % GLYPHS.length];
              ctx.fillText(g, x + CELL / 2, y + CELL / 2);
            }
          }
        }
      }
      raf = requestAnimationFrame(draw);
    }
    draw();

    window.addEventListener("resize", size);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", size);
    };
  }, []);

  return (
    <div ref={marker} className="pointer-events-none h-0 w-full">
      <canvas
        ref={canvas}
        className="pointer-events-none fixed inset-0 z-30 h-full w-full"
      />
    </div>
  );
}