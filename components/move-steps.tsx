import type { MoveInfo } from "@/lib/moves/catalogue";
import { MovePose } from "./move-art";

/** All the steps as manga panels, the first with the hand drawing. `step` is the current one; earlier ones are done. */
export function MoveSteps({ id, move, step }: { id: string; move: MoveInfo; step: number }) {
  return (
    <section id={id} aria-label={`How to do ${move.name}`} className="mb-2 w-[calc(100%-1.5rem)] max-w-96">
      {/* The black behind the panels makes the lines between them. */}
      <ol className="grid grid-cols-2 gap-1 overflow-hidden border-4 border-black bg-black text-base leading-tight font-black">
        {move.steps.map((text, i) => {
          const done = i < step;
          const current = i === step;
          return (
            <li
              key={text}
              aria-current={current ? "step" : undefined}
              // The lower two lean, and stick out at the sides to hide their other slanted edge.
              className={`${current ? "bg-accent text-ink" : "bg-white text-black"} ${["col-span-2", "-ml-4 -skew-x-12 pl-4", "-mr-4 -skew-x-12 pr-4"][i]}`}
            >
              <div className={`flex items-center gap-2 px-3 ${i ? "min-h-14 skew-x-12 py-2" : "py-1"}`}>
                <span aria-hidden className="font-display text-xl">
                  {done ? "✓" : i + 1}
                </span>
                <span className="flex-1">
                  {text}
                  {done && <span className="sr-only"> (done)</span>}
                </span>
                {i === 0 && <MovePose id={move.id} />}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
