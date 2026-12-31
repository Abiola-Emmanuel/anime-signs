import { useEffect, useLayoutEffect, useRef } from "react";
import { MOVES } from "@/lib/moves/catalogue";
import { MiddleButton } from "./middle-button";
import { MoveIcon } from "./move-art";

/** Every move gets the same width, so growing the selected one never shifts the row. */
const SLOT = 84;
const WIDTH = SLOT * 5;
/** The row counts as stopped after this long without a scroll event. Older iPhones have no scrollend. */
const SETTLE_MS = 100;

export function MovePicker({ selected, onSelect }: { selected: number; onSelect: (index: number) => void }) {
  const rowRef = useRef<HTMLDivElement>(null);
  const middleRef = useRef<HTMLButtonElement>(null);
  const hadFocus = useRef(false);
  const settle = useRef(0);

  useLayoutEffect(() => {
    const row = rowRef.current!;
    // After a swipe the row is already there.
    if (Math.round(row.scrollLeft / SLOT) !== selected) row.scrollTo({ left: selected * SLOT });
    // The focused button was just replaced, so its focus would be lost.
    if (hadFocus.current) middleRef.current!.focus({ preventScroll: true });
  }, [selected]);

  useEffect(() => () => clearTimeout(settle.current), []);

  function onScroll() {
    clearTimeout(settle.current);
    settle.current = window.setTimeout(() => {
      const middle = Math.round(rowRef.current!.scrollLeft / SLOT);
      if (middle !== selected) onSelect(middle);
    }, SETTLE_MS);
  }

  return (
    <div
      ref={rowRef}
      role="group"
      aria-label="Moves"
      onScroll={onScroll}
      onFocus={() => (hadFocus.current = true)}
      // React sends no blur when it replaces the focused button, so this only sees real exits.
      onBlur={(event) => (hadFocus.current = event.currentTarget.contains(event.relatedTarget))}
      // Padding percentages use the parent's width, which can be wider than the row.
      style={{ maxWidth: WIDTH, paddingInline: `calc(min(50%, ${WIDTH / 2}px) - ${SLOT / 2}px)` }}
      className="flex h-28 w-full snap-x snap-mandatory items-center overflow-x-auto overscroll-x-contain scroll-smooth [scrollbar-width:none] motion-reduce:scroll-auto"
    >
      {MOVES.map((move, i) => (
        <div key={move.id} style={{ width: SLOT }} className="flex shrink-0 snap-center justify-center">
          {i === selected ? (
            <MiddleButton move={move} ref={middleRef} />
          ) : (
            <button
              aria-label={move.name}
              aria-pressed={false}
              onClick={() => onSelect(i)}
              className="grid size-15 shrink-0 place-items-center rounded-full bg-white text-black outline-offset-3 transition-transform duration-200 focus-visible:outline-3 focus-visible:outline-white motion-reduce:transition-none starting:scale-[1.47]"
            >
              <MoveIcon id={move.id} className="size-7" />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
