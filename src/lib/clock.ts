const FULL_TURN = Math.PI * 2;

/**
 * Rotation of each hand in radians, measured from 12 o'clock.
 * Negative, because positive rotation is anticlockwise in three.js.
 */
export function getHandAngles(time: Date) {
  const seconds = time.getSeconds() + time.getMilliseconds() / 1000;
  const minutes = time.getMinutes() + seconds / 60;
  const hours = time.getHours() + minutes / 60;

  return {
    hour: (-hours / 12) * FULL_TURN,
    minute: (-minutes / 60) * FULL_TURN,
    second: (-seconds / 60) * FULL_TURN,
  };
}

/**
 * The time that drives the wheels. The ticking reads the same clock, so it is
 * heard exactly when the balance passes its middle.
 */
export function getMovementSeconds() {
  return performance.now() / 1000;
}
