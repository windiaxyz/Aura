import { palette } from "@/theme/theme";
import type { AuraReading, AuraTraits, ImageSignals, ReadingSection } from "@/types";

/**
 * Reading generator — local, deterministic, no network.
 *
 * Style rules baked into the phrase pools:
 *  - No "radiant", "powerful", "spiritual journey", or chakra references.
 *  - Observational, grounded; psychology-adjacent rather than mystical.
 *  - Each section reads as a distinct claim, not a horoscope refrain.
 *
 * The same `(signals, traits)` pair will always produce the same reading.
 * Swap in `generateReadingWithLLM` later by keeping this function's signature.
 */

type Bucket = "low" | "mid" | "high";

function bucket(value: number): Bucket {
  return value < 0.34 ? "low" : value < 0.67 ? "mid" : "high";
}

interface SeededRng {
  next(): number;
  pick<T>(arr: readonly T[]): T;
}

function seededRng(seed: number): SeededRng {
  let state = seed >>> 0;
  if (state === 0) state = 0x9e3779b9;
  return {
    next() {
      // xorshift32 — fine for picking phrase variants.
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      return ((state >>> 0) % 1_000_000) / 1_000_000;
    },
    pick<T>(arr: readonly T[]): T {
      return arr[Math.floor(this.next() * arr.length) % arr.length];
    },
  };
}

function hashSignals(signals: ImageSignals): number {
  const parts = [
    signals.brightness,
    signals.warmth,
    signals.saturation,
    signals.contrast,
    signals.smileIntensity,
    signals.symmetryScore,
    signals.poseOpenness,
    signals.facePosition.x,
    signals.facePosition.y,
    signals.headTilt + 1,
  ];
  let h = 2166136261;
  for (const p of parts) {
    const v = Math.floor(p * 1_000_003);
    h ^= v;
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// ---------- Phrase pools ----------
//
// Each pool is keyed by a trait bucket. Variants are interchangeable inside
// their bucket; the generator picks one deterministically per reading.

const intake = {
  low: [
    "You're filtering the room before you commit to it. Most of what's around you arrives muted, and that distance gives you time to decide what's worth letting closer.",
    "Right now you absorb selectively. Conversations land partway in — taken in for shape but not yet for weight.",
    "There's a thin gate on what reaches you. You're not closed off, just choosing what gets a real response.",
  ],
  mid: [
    "You're meeting your environment at a reasonable pace. Information lands, gets weighed, and either takes root or moves on without drama.",
    "What's around you is reaching you cleanly. Nothing is overwhelming, nothing is being shrugged off — a working signal.",
    "You're absorbing at conversational depth. People register; details register; the day isn't slipping past you.",
  ],
  high: [
    "You're taking in more than you're letting on. Tone, pause, the small expressions other people are using — all of it is being picked up and stored.",
    "Your intake is wide open. Mood in a room moves you faster than facts do, which is useful and also occasionally expensive.",
    "Something in you is reading the temperature of every space you enter. It's perceptive work, even when you don't name it that way.",
  ],
} as const;

const output = {
  guarded: [
    "What you put out arrives a half-step after you intend it. People feel a careful pause from you — not coldness, more like editing in real time.",
    "Your outward presence is composed. You broadcast less than you contain, and the people around you sense the reserve and respect it.",
  ],
  neutral: [
    "You take up the space you're given without insisting on more. People don't have to read you carefully — what's on the surface tracks with what's underneath.",
    "Your presence registers without announcing itself. You leave a clear, unembellished impression most of the time.",
  ],
  open: [
    "You arrive in a room a few seconds before your words do. That openness invites real responses but also asks you to set your own pace.",
    "Your signal carries. People orient toward you without being asked, and you're already adjusting to that attention by the time you notice it.",
  ],
} as const;

const core = {
  airy: [
    "Your emotional baseline is moving — not unstable, but lit from underneath. Things shift quickly and resolve quickly, and you've learned to trust the loop.",
    "There's a lightness at center that doesn't equal absence. You re-set faster than most; what bothers you doesn't usually stay overnight.",
  ],
  balanced: [
    "Your center is steady without being stiff. Feelings register at full volume and then return to a recognizable resting tone.",
    "There's a clear shape to your interior right now. You can name what you're feeling, which is most of the work.",
  ],
  dense: [
    "Your core is carrying weight today — not heaviness for its own sake, but something concentrated that hasn't fully unpacked yet.",
    "There's depth at center. You're metabolizing something layered, and it's drawing energy that would otherwise go outward.",
  ],
} as const;

const cognitive = {
  low: [
    "Your thinking is quieter than usual. That isn't dullness — it's the part of cognition that runs underneath language, and it's doing the heavier lifting right now.",
    "The mental field reads soft and patient. Ideas are forming below the surface; pushing them up too fast would cost you the shape of them.",
  ],
  mid: [
    "Your attention is operating at a usable bandwidth. You can hold two things at once without one collapsing into the other.",
    "Mental clarity is intact. You're moving between modes — observing, deciding, drafting — with light friction between them.",
  ],
  high: [
    "Your cognitive field is bright and a little restless. Ideas are arriving faster than you can finish each one, which is a creative state with a cost.",
    "There's a lot of light up there. You're connecting things that don't usually share a line, and you'll want a place to put them down.",
  ],
} as const;

const upper = {
  low: [
    "The arc above you is short and close. You're working at near-distance — what's in the next week, not what's in the next year.",
    "Your forward field is held in tight. You're not avoiding the long view; you've just decided the near view deserves the attention right now.",
  ],
  mid: [
    "There's a steady lift overhead — a sense of something being assembled, even when you can't yet name the shape of it.",
    "Your forward direction is legible. You aren't certain about the destination, but you're certain about the next move, which is enough.",
  ],
  high: [
    "The field above you reaches further than the day requires. You're holding a longer arc than you're letting on, and parts of you are already living there.",
    "Something larger is being tracked here — not a plan, more like a horizon you keep checking against without saying so.",
  ],
} as const;

// ---------- Section assembly ----------

function intakeSection(traits: AuraTraits, signals: ImageSignals, rng: SeededRng): ReadingSection {
  const b = bucket(signals.brightness * 0.5 + signals.contrast * 0.5);
  return {
    label: "01 — INCOMING ENERGY",
    zone: "Right Side",
    heading: headingFromBucket("intake", b),
    body: rng.pick(intake[b]),
    colorKey: traits.intakeColor,
  };
}

function outputSection(traits: AuraTraits, _signals: ImageSignals, rng: SeededRng): ReadingSection {
  return {
    label: "02 — OUTGOING ENERGY",
    zone: "Left Side",
    heading: headingFromPosture(traits.posture),
    body: rng.pick(output[traits.posture]),
    colorKey: traits.outputColor,
  };
}

function coreSection(traits: AuraTraits, _signals: ImageSignals, rng: SeededRng): ReadingSection {
  return {
    label: "03 — CORE STATE",
    zone: "Center / Chest",
    heading: headingFromDensity(traits.density),
    body: rng.pick(core[traits.density]),
    colorKey: traits.coreColor,
  };
}

function cognitiveSection(traits: AuraTraits, signals: ImageSignals, rng: SeededRng): ReadingSection {
  const b = bucket(signals.contrast * 0.6 + signals.saturation * 0.4);
  return {
    label: "04 — COGNITIVE FIELD",
    zone: "Head Area",
    heading: headingFromBucket("cognitive", b),
    body: rng.pick(cognitive[b]),
    colorKey: traits.cognitiveColor,
  };
}

function upperSection(traits: AuraTraits, signals: ImageSignals, rng: SeededRng): ReadingSection {
  const b = bucket(signals.poseOpenness * 0.6 + signals.brightness * 0.4);
  return {
    label: "05 — UPPER ARC",
    zone: "Above Head",
    heading: headingFromBucket("upper", b),
    body: rng.pick(upper[b]),
    colorKey: traits.upperColor,
  };
}

function headingFromBucket(kind: "intake" | "cognitive" | "upper", b: Bucket): string {
  const map: Record<typeof kind, Record<Bucket, string[]>> = {
    intake: {
      low: ["A selective channel", "Filtering at the gate", "Holding the door narrow"],
      mid: ["A working signal", "Conversational depth", "Even reception"],
      high: ["A wide open antenna", "Reading the room", "High-bandwidth intake"],
    },
    cognitive: {
      low: ["Quiet thinking", "Underneath language", "Working below the surface"],
      mid: ["Usable bandwidth", "Light, clean attention", "Holding two threads"],
      high: ["A bright, restless field", "Faster than the page", "Connecting unlike things"],
    },
    upper: {
      low: ["A short forward arc", "Near-distance work", "Held close on purpose"],
      mid: ["A steady lift", "Direction without certainty", "Quietly assembling"],
      high: ["A longer horizon", "Tracking something larger", "Forward field extended"],
    },
  };
  const arr = map[kind][b];
  return arr[0];
}

function headingFromPosture(posture: AuraTraits["posture"]): string {
  return {
    guarded: "Composed broadcast",
    neutral: "Unembellished signal",
    open: "Arrives ahead of words",
  }[posture];
}

function headingFromDensity(density: AuraTraits["density"]): string {
  return {
    airy: "Light at center",
    balanced: "A clear interior shape",
    dense: "Carrying weight",
  }[density];
}

// ---------- Summary ----------

const summaryOpeners = [
  "Across the field",
  "Read together",
  "As a single picture",
  "Taken as a whole",
];

const summaryCadence = [
  "the colors don't fight each other; they handoff.",
  "the layers track the same person, just at different distances.",
  "there is more agreement between zones than not.",
  "the signal is consistent without being uniform.",
];

const summaryClosers = {
  low: [
    "You're conserving more than performing this week. That's a defensible posture, not a retreat.",
    "The reading suggests an internal week — work that doesn't need an audience to count.",
  ],
  mid: [
    "Nothing in the field is off-baseline. You can move at your usual speed without giving anything up.",
    "The picture is durable — you're not borrowing energy from one zone to fund another.",
  ],
  high: [
    "There's surplus here. The risk isn't burnout; it's spending the surplus on the wrong room.",
    "You're operating with bandwidth to spare. Use it on something that returns the favor.",
  ],
} as const;

function buildSummary(traits: AuraTraits, signals: ImageSignals, rng: SeededRng): string {
  const energy = bucket((signals.brightness + signals.saturation + traits.expressiveness) / 3);
  const opener = rng.pick(summaryOpeners);
  const middle = rng.pick(summaryCadence);
  const closer = rng.pick(summaryClosers[energy]);
  return `${opener}, ${middle} ${closer}`;
}

// ---------- Public API ----------

export function generateReading(signals: ImageSignals, traits: AuraTraits): AuraReading {
  const seed = hashSignals(signals);
  const rng = seededRng(seed);

  const sections: ReadingSection[] = [
    intakeSection(traits, signals, rng),
    outputSection(traits, signals, rng),
    coreSection(traits, signals, rng),
    cognitiveSection(traits, signals, rng),
    upperSection(traits, signals, rng),
  ];

  const summary = buildSummary(traits, signals, rng);

  const dominant = palette[traits.coreColor].dominant;
  const secondary = palette[traits.upperColor].dominant;

  return {
    id: seed.toString(36),
    createdAt: Date.now(),
    signals,
    traits,
    sections,
    summary,
    dominantColor: dominant,
    secondaryColor: secondary,
  };
}
