import type { ReactNode } from "react";

const MINUTES = 60;
const MINUTES_PER_HOUR_MARK = 5;
const DEGREES_PER_MINUTE = 360 / MINUTES;

/** The drawing is 200 units wide, with the centre of the dial at 0. */
const VIEW_BOX = "-100 -100 200 200";
const OUTER_RADIUS = 98;
const MINUTE_LENGTH = 5;
const HOUR_LENGTH = 11;

type DialMarksProps = {
  /** Share of the marks that glow, clockwise from 12, from 0 to 1. */
  lit: number;
  className?: string;
  /** Anything else to draw on the dial, in the same units. */
  children?: ReactNode;
};

/** The sixty minute marks of a watch, drawn as thin lines. */
export function DialMarks({ lit, className, children }: DialMarksProps) {
  return (
    <svg
      viewBox={VIEW_BOX}
      aria-hidden="true"
      className={`stroke-foreground ${className ?? ""}`}
    >
      {Array.from({ length: MINUTES }, (_, minute) => {
        const isHour = minute % MINUTES_PER_HOUR_MARK === 0;
        const isLit = minute < lit * MINUTES;
        return (
          <line
            key={minute}
            y1={-OUTER_RADIUS}
            y2={-OUTER_RADIUS + (isHour ? HOUR_LENGTH : MINUTE_LENGTH)}
            transform={`rotate(${minute * DEGREES_PER_MINUTE})`}
            strokeWidth={isHour ? 1 : 0.5}
            className={`transition-opacity duration-500 motion-reduce:transition-none ${
              isLit ? "opacity-90" : "opacity-20"
            }`}
          />
        );
      })}
      {children}
    </svg>
  );
}
