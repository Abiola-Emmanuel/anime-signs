import { useEffect, useEffectEvent, useState } from "react";
import { accentStyle, MOVES } from "@/lib/moves/catalogue";
import { hasSeenSteps, rememberSteps } from "@/lib/seen-steps";
import { MovePicker } from "./move-picker";
import { MoveSteps } from "./move-steps";
import { Slant } from "./slant";
import { SpeedLines } from "./speed-lines";
import { SquareButton } from "./square-button";

export interface Progress {
  /** Current step; earlier ones are done. */
  step: number;
  blasting: boolean;
  hint: string | null;
}

/** Below the close button, with room for the tilt to rise towards the "?" button. */
const NAME_PLACE = "pointer-events-none absolute left-0 top-safe mt-20 origin-top-left -rotate-3 font-display leading-tight";

/** Everything on top of the camera that belongs to the moves. */
export function MoveControls({
  selected,
  onSelect,
  progress,
  className,
}: {
  selected: number;
  onSelect: (index: number) => void;
  progress: Progress;
  className: string;
}) {
  const move = MOVES[selected];
  const { step, blasting, hint } = progress;
  const [open, setOpen] = useState(() => !hasSeenSteps(move.id));

  useEffect(() => rememberSteps(move.id), [move.id]);

  function select(index: number) {
    onSelect(index);
    setOpen(!hasSeenSteps(MOVES[index].id));
  }

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!by || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    select((selected + by + MOVES.length) % MOVES.length);
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKey(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  // After the blast the first step is next. During it, keep the last one while the text fades out.
  const line = hint ?? move.steps[blasting ? 2 : step % 3];

  return (
    <div style={accentStyle(move)}>
      <div className={className}>
        <SquareButton
          aria-label="How to do this move"
          aria-expanded={open}
          aria-controls="move-steps"
          onClick={() => setOpen(!open)}
          className="right-safe"
        >
          ?
        </SquareButton>

        {/* The key restarts the slam for every newly selected move. */}
        <div aria-hidden className={`${NAME_PLACE} text-[min(7.5vw,2.5rem)]`}>
          <div key={move.id} className="animate-slam">
            <Slant className="py-1">{move.name}</Slant>
          </div>
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center">
          <h2 className="sr-only">{move.name}</h2>
          {open && <MoveSteps id="move-steps" move={move} step={step} />}

          <p role="status" className="relative z-10 -mb-7 origin-bottom-left -rotate-2 self-start text-base font-black">
            {/* The key restarts the snap for every new line. */}
            <span key={line} className="block animate-snap">
              <Slant className="py-0.5">{line}</Slant>
            </span>
          </p>
          <div className="pointer-events-auto flex w-full justify-center bg-black pt-5 pb-safe [clip-path:polygon(0_1.5rem,100%_0,100%_100%,0_100%)]">
            <MovePicker selected={selected} onSelect={select} />
          </div>
        </div>
      </div>

      {/* Outside the part that fades, and always in the page so it can slide out again. */}
      <div aria-hidden className={`pointer-events-none transition-opacity duration-200 ${blasting ? "" : "opacity-0"}`}>
        <SpeedLines className="fill-white stroke-black" />
        <div className={`${NAME_PLACE} text-[min(9.5vw,6rem)]`}>
          <div
            className={`transition-transform duration-150 ease-out motion-reduce:translate-x-0 motion-reduce:transition-none ${blasting ? "" : "-translate-x-[110%]"}`}
          >
            <Slant className="py-2">{move.name}</Slant>
          </div>
        </div>
      </div>
    </div>
  );
}
