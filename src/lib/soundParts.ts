/**
 * The sounds of the watch. There are no recordings: every sound is built in the
 * browser from filtered noise (knocks, moving air) and pure tones (metal, music).
 * Times are in seconds on the clock of the AudioContext, frequencies in hertz
 * and volumes from 0 to 1.
 */

/** The places where a sound can enter on its way to the speakers. */
export type Mixer = {
  context: AudioContext;
  /** Everything but the ticking enters here. */
  output: GainNode;
  /** The ticking passes the case first: a low frequency sounds muffled. */
  caseFilter: BiquadFilterNode;
  /** Takes the low part out of the ticking: a high frequency sounds tiny. */
  bodyFilter: BiquadFilterNode;
  tickVolume: GainNode;
  humVolume: GainNode;
  /** The volume of the whole, for fading in and out. */
  master: GainNode;
  noise: AudioBuffer;
};

const NOISE_SECONDS = 2;
const OUTPUT_VOLUME = 1.3;
const ECHO_SECONDS = 1.8;
const ECHO_VOLUME = 0.4;
/** How steeply the echo dies away. */
const ECHO_FALL = 4;

/** Exponential ramps cannot start or end at zero, so this stands for silence. */
const SILENCE = 0.0001;
/** A source runs this much longer than its sound, so its end is never cut. */
const TAIL_SECONDS = 0.02;

/** How dull the ticking is in the closed watch and how clear in the open one. */
const MUFFLED_FREQUENCY = 2600;
const CLEAR_FREQUENCY = 9000;

/** The ticking of the first scene: thin and faint, like a watch on the wrist. */
const TINY_TICK = { lowestFrequency: 3000, volume: 0.3 };
/** The ticking of all other scenes, with its low thud. */
const FULL_TICK = { lowestFrequency: 20, volume: 1 };

const HUM_VOLUME = 0.035;
/** Changes that follow the scroll arrive this softly. */
const GLIDE_SECONDS = 0.2;

/** Random samples. `getVolume` shapes them, from 0 (start) to 1 (end). */
function createNoise(
  context: AudioContext,
  seconds: number,
  getVolume: (position: number) => number,
) {
  const length = Math.round(context.sampleRate * seconds);
  const buffer = context.createBuffer(2, length, context.sampleRate);
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const samples = buffer.getChannelData(channel);
    for (let i = 0; i < length; i++) {
      samples[i] = (Math.random() * 2 - 1) * getVolume(i / length);
    }
  }
  return buffer;
}

/**
 * caseFilter → bodyFilter → tickVolume → output, and humVolume → output.
 * output → (also through the echo) → limiter → master → speakers
 */
export function createMixer(context: AudioContext): Mixer {
  const master = context.createGain();
  master.connect(context.destination);

  // Holds back the peaks when several sounds meet.
  const limiter = new DynamicsCompressorNode(context, {
    threshold: -10,
    ratio: 12,
    attack: 0.001,
  });
  limiter.connect(master);

  const output = new GainNode(context, { gain: OUTPUT_VOLUME });
  output.connect(limiter);

  const echo = new ConvolverNode(context, {
    buffer: createNoise(
      context,
      ECHO_SECONDS,
      (position) => (1 - position) ** ECHO_FALL,
    ),
  });
  output
    .connect(echo)
    .connect(new GainNode(context, { gain: ECHO_VOLUME }))
    .connect(limiter);

  const caseFilter = new BiquadFilterNode(context, {
    type: "lowpass",
    frequency: MUFFLED_FREQUENCY,
  });
  const bodyFilter = new BiquadFilterNode(context, {
    type: "highpass",
    frequency: TINY_TICK.lowestFrequency,
  });
  const tickVolume = new GainNode(context, { gain: TINY_TICK.volume });
  caseFilter.connect(bodyFilter).connect(tickVolume).connect(output);

  const humVolume = new GainNode(context, { gain: 0 });
  humVolume.connect(output);

  return {
    context,
    output,
    caseFilter,
    bodyFilter,
    tickVolume,
    humVolume,
    master,
    noise: createNoise(context, NOISE_SECONDS, () => 1),
  };
}

type Envelope = {
  volume: number;
  /** Seconds to full volume, and from there back to silence. */
  attack?: number;
  decay: number;
};

/** A volume that rises and dies away. Returns the node to play into. */
function createEnvelope(
  { context }: Mixer,
  destination: AudioNode,
  start: number,
  { volume, attack = 0.001, decay }: Envelope,
) {
  const gain = new GainNode(context, { gain: SILENCE });
  gain.gain.setValueAtTime(SILENCE, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + attack);
  gain.gain.exponentialRampToValueAtTime(SILENCE, start + attack + decay);
  gain.connect(destination);
  return { input: gain, end: start + attack + decay };
}

type NoiseSound = Envelope & {
  frequency: number;
  /** The frequency glides to this one, like something that passes by. */
  glideTo?: number;
  /** Higher means a narrower band: more of a ring, less of a hiss. */
  sharpness: number;
};

function playNoise(
  mixer: Mixer,
  start: number,
  { frequency, glideTo, sharpness, ...envelope }: NoiseSound,
  destination: AudioNode = mixer.output,
) {
  const { input, end } = createEnvelope(mixer, destination, start, envelope);
  const band = new BiquadFilterNode(mixer.context, {
    type: "bandpass",
    frequency,
    Q: sharpness,
  });
  if (glideTo) {
    band.frequency.setValueAtTime(frequency, start);
    band.frequency.exponentialRampToValueAtTime(glideTo, end);
  }
  const source = new AudioBufferSourceNode(mixer.context, {
    buffer: mixer.noise,
    loop: true,
  });
  source.connect(band).connect(input);
  // Another piece of the noise each time, so no two knocks are identical.
  source.start(start, Math.random() * NOISE_SECONDS);
  source.stop(end + TAIL_SECONDS);
}

type Tone = Envelope & { frequency: number; type?: OscillatorType };

function playTone(
  mixer: Mixer,
  start: number,
  { frequency, type = "sine", ...envelope }: Tone,
  destination: AudioNode = mixer.output,
) {
  const { input, end } = createEnvelope(mixer, destination, start, envelope);
  const source = new OscillatorNode(mixer.context, { frequency, type });
  source.connect(input);
  source.start(start);
  source.stop(end + TAIL_SECONDS);
}

/**
 * One beat of a mechanical watch is three knocks a few milliseconds apart: the
 * escape wheel is unlocked, pushes the balance and is caught again.
 */
const KNOCKS = [
  { delay: 0, frequency: 2600, volume: 0.35, decay: 0.016 },
  { delay: 0.005, frequency: 3900, volume: 0.55, decay: 0.022 },
  { delay: 0.013, frequency: 1900, volume: 1, decay: 0.028 },
];
/** The way back sounds a little lower: the "tock". */
const TOCK_PITCH = 0.86;
/** Each knock also makes the metal ring, above its own frequency. */
const RING_PITCH = 1.31;
const RING = { volume: 0.07, decay: 0.03 };
/** The case answers the last knock with a soft thud. */
const THUD = { frequency: 175, volume: 0.15, decay: 0.07 };

export function playTick(mixer: Mixer, start: number, isTock: boolean) {
  const { caseFilter } = mixer;
  const pitch = isTock ? TOCK_PITCH : 1;

  for (const { delay, frequency, volume, decay } of KNOCKS) {
    playNoise(
      mixer,
      start + delay,
      { frequency: frequency * pitch, sharpness: 5, volume, decay },
      caseFilter,
    );
    playTone(
      mixer,
      start + delay,
      {
        frequency: frequency * pitch * RING_PITCH,
        volume: RING.volume * volume,
        decay: RING.decay,
      },
      caseFilter,
    );
  }
  playTone(
    mixer,
    start + KNOCKS[KNOCKS.length - 1].delay,
    { ...THUD, frequency: THUD.frequency * pitch },
    caseFilter,
  );
}

function mix(from: number, to: number, share: number) {
  return from + (to - from) * share;
}

/**
 * Follows the story. `openness` lets more of the ticking out of the case;
 * `fullness` brings in the hum and the body of the ticking. Both go from 0 to 1.
 * The tiny ticking is not muffled, or nothing would be left of it.
 */
export function setMood(
  { context, caseFilter, bodyFilter, tickVolume, humVolume }: Mixer,
  openness: number,
  fullness: number,
) {
  const clearness = Math.max(openness, 1 - fullness);
  const targets: [AudioParam, number][] = [
    [
      caseFilter.frequency,
      mix(MUFFLED_FREQUENCY, CLEAR_FREQUENCY, clearness),
    ],
    [
      bodyFilter.frequency,
      mix(TINY_TICK.lowestFrequency, FULL_TICK.lowestFrequency, fullness),
    ],
    [tickVolume.gain, mix(TINY_TICK.volume, FULL_TICK.volume, fullness)],
    [humVolume.gain, HUM_VOLUME * fullness],
  ];
  for (const [param, target] of targets) {
    param.setTargetAtTime(target, context.currentTime, GLIDE_SECONDS);
  }
}

/** Two small metal parts that click into each other. */
function playLatch(mixer: Mixer, start: number, volume: number) {
  const second = start + 0.028;
  playNoise(mixer, start, {
    frequency: 2400,
    sharpness: 4,
    volume: 1.6 * volume,
    decay: 0.02,
  });
  playNoise(mixer, second, {
    frequency: 4300,
    sharpness: 7,
    volume: 1.1 * volume,
    decay: 0.03,
  });
  playTone(mixer, second, {
    frequency: 3150,
    volume: 0.07 * volume,
    decay: 0.16,
  });
}

/** An open fifth on A, which is neither happy nor sad. */
const CHORD = [110, 165, 220, 330];
/** High and faint, like light on metal. */
const GLINTS = [2093, 3136, 4699];

/** The chord climbs when the watch opens and comes down when it closes. */
export function playLayers(mixer: Mixer, start: number, isOpening: boolean) {
  const chord = isOpening ? CHORD : [...CHORD].reverse();
  chord.forEach((frequency, index) =>
    playTone(mixer, start + index * 0.16, {
      frequency,
      type: "triangle",
      volume: 0.16,
      attack: 0.5,
      decay: 2,
    }),
  );
  playLatch(mixer, start, 0.35);
  GLINTS.forEach((frequency, index) =>
    playTone(mixer, start + 0.7 + index * 0.13, {
      frequency,
      volume: 0.03,
      decay: 1.3,
    }),
  );
}

/** Air while the watch turns around, then the new strap clicks into place. */
export function playStrapTurn(mixer: Mixer, start: number) {
  playNoise(mixer, start, {
    frequency: 350,
    glideTo: 1100,
    sharpness: 0.9,
    volume: 0.42,
    attack: 0.55,
    decay: 0.55,
  });
  playNoise(mixer, start + 0.95, {
    frequency: 900,
    glideTo: 300,
    sharpness: 1,
    volume: 0.25,
    attack: 0.1,
    decay: 0.5,
  });
  for (const frequency of [147, 220]) {
    playTone(mixer, start + 0.5, {
      frequency,
      type: "triangle",
      volume: 0.12,
      attack: 0.6,
      decay: 1.6,
    });
  }
  playLatch(mixer, start + 1.65, 0.6);
}

/** Two almost equal tones beat against each other, so the hum seems to breathe. */
const HUM_FREQUENCIES = [55, 55.35, 82.4, 110.3, 164.9];
/** Cuts the sharp upper part of the sawtooth waves. */
const HUM_BRIGHTNESS = 420;

/** The low hum, silent in the first scene. It plays until the context is closed. */
export function startHum({ context, humVolume }: Mixer) {
  const filter = new BiquadFilterNode(context, {
    type: "lowpass",
    frequency: HUM_BRIGHTNESS,
  });
  filter.connect(humVolume);

  for (const frequency of HUM_FREQUENCIES) {
    const source = new OscillatorNode(context, { type: "sawtooth", frequency });
    source.connect(filter);
    source.start();
  }
}
