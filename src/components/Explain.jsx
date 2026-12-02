/* ---------- EDIT THESE ---------- */
const HEADLINE_1 = "BEYOND THE";
const HEADLINE_2 = "DEFAULT MIND";
const BODY =
  "Traditional education often expects every mind to process, understand, and retain information in the same way. We're challenging that expectation by creating an experience that adapts to different ways of thinking, processing, and learning. Because your mind shouldn't have to conform to a system that was never designed around it.";
/* -------------------------------- */

export default function Explain() {
  return (
    <section
      id="how"
      className="w-full bg-[#0a0a0a] px-6 pb-4 pt-16 md:px-10 md:pb-4 md:pt-20"
    >
      <div className="mx-auto w-full max-w-4xl">
        <h2 className="ml-auto max-w-[36rem] text-right font-['Unbounded'] text-[clamp(1.5rem,4.2vw,3.5rem)] font-black uppercase leading-[1.05] tracking-tight">
          {HEADLINE_1}
          <br />
          {HEADLINE_2}
        </h2>

        <p className="mt-6 max-w-[26rem] font-['Unbounded'] text-[clamp(0.8rem,1.2vw,1rem)] font-medium leading-snug tracking-tight">
          {BODY}
        </p>
      </div>
    </section>
  );
}