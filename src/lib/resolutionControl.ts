/** Slower than this feels jerky while scrolling. */
const LOWEST_FRAME_RATE = 45;
/** At this rate the device may have power to spare. */
const SMOOTH_FRAME_RATE = 55;
/** Long enough for one short hiccup not to count. */
const SAMPLE_SECONDS = 2;
/** Smooth seconds before a sharper picture is tried again. */
const FIRST_WAIT_SECONDS = 10;
/** Canvas pixels per CSS pixel change in these steps. */
const STEP = 0.25;
/** The picture never gets coarser than this share of the screen's own pixels. */
const LOWEST_SHARE = 0.5;
/** Below one canvas pixel per CSS pixel the watch would look blurred. */
const LOWEST_RESOLUTION = 1;

/**
 * Picks the resolution of the canvas from the time each frame takes. Returns a
 * function that takes a frame's length and the current resolution, and answers
 * with the resolution to use from now on.
 *
 * A slow device gets a softer picture instead of a jerky one. Once it has been
 * smooth for a while, one step up is tried. Each failed try doubles the wait,
 * so the picture does not keep switching to and fro.
 */
export function createResolutionControl(highest: number) {
  const lowest = Math.max(highest * LOWEST_SHARE, LOWEST_RESOLUTION);
  let frames = 0;
  let seconds = 0;
  let smoothSeconds = 0;
  let waitSeconds = FIRST_WAIT_SECONDS;
  let isTrying = false;

  return (frameSeconds: number, current: number) => {
    frames += 1;
    seconds += frameSeconds;
    if (seconds < SAMPLE_SECONDS) return current;

    const frameRate = frames / seconds;
    const sampled = seconds;
    frames = 0;
    seconds = 0;

    if (frameRate < LOWEST_FRAME_RATE) {
      if (isTrying) waitSeconds *= 2;
      isTrying = false;
      smoothSeconds = 0;
      // The work grows with the square of the resolution, hence the root.
      const target = current * Math.sqrt(frameRate / SMOOTH_FRAME_RATE);
      return Math.max(Math.floor(target / STEP) * STEP, lowest);
    }

    isTrying = false;
    smoothSeconds = frameRate < SMOOTH_FRAME_RATE ? 0 : smoothSeconds + sampled;
    if (current >= highest || smoothSeconds < waitSeconds) return current;

    isTrying = true;
    smoothSeconds = 0;
    return Math.min(current + STEP, highest);
  };
}
