import { useState } from "react";
import type { MoveInfo } from "@/lib/moves/catalogue";
import { MovePose } from "./move-art";

export interface Progress {
  /** Current step; earlier ones are done. */
  step: number;
  blasting: boolean;
  hint: string | null;
}

/** Sits in the top right corner, so the middle of the screen stays free. */
export function MoveCard({ move, progress }: { move: MoveInfo; progress: Progress }) {
  const [open, setOpen] = useState(true);
  const { step, blasting, hint } = progress;

  return (
    <div className="pointer-events-none absolute right-3 top-3 flex w-60 flex-col items-end gap-2">
      <button
        aria-label="Instructions"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="pointer-events-auto size-11 rounded-full bg-black/65 text-lg font-medium outline-offset-2 hover:bg-black/80 focus-visible:outline-2 focus-visible:outline-cyan-400"
      >
        ?
      </button>

      {open && (
        <section
          aria-label={`How to do ${move.name}`}
          className={`flex w-full items-center gap-2 rounded-xl bg-black/65 p-2.5 transition-opacity duration-300 ${blasting ? "opacity-0" : "opacity-100"}`}
        >
          <MovePose id={move.id} />
          <ol className="flex-1 space-y-1 text-[13px] leading-tight">
            {move.steps.map((text, i) => {
              const done = i < step;
              const current = i === step;
              return (
                <li
                  key={text}
                  aria-current={current ? "step" : undefined}
                  className={`flex gap-1.5 ${current ? "font-semibold text-white" : "text-white/60"}`}
                >
                  <span aria-hidden className={`w-3 shrink-0 ${done ? "text-emerald-400" : ""}`}>
                    {done ? "✓" : i + 1}
                  </span>
                  <span>
                    {text}
                    {done && <span className="sr-only"> (done)</span>}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {/* Always in the page, so screen readers announce new hints. */}
      <p role="status" className={hint ? "rounded-lg bg-amber-300 px-2.5 py-1 text-sm font-medium text-black" : "sr-only"}>
        {hint}
      </p>
    </div>
  );
}
