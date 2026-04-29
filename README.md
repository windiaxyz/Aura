# AuraLens

A modern, structured "energy reading" app. Capture a portrait, and AuraLens
returns a layered visual overlay plus a five-zone written reading designed to
feel observational and grounded — not mystical.

## Stack

- Expo SDK 52 + Expo Router 4
- React Native 0.76 (new architecture)
- `react-native-svg` for the aura overlay
- `react-native-reanimated` for the scan + reveal
- `expo-camera`, `expo-image-manipulator`, `expo-media-library`, `expo-sharing`

No backend, no network calls. Analysis and reading generation run locally.

## Run it

```bash
npm install
npx expo start
```

Press `i` for iOS simulator, `a` for Android emulator, or scan the QR with
Expo Go on a device. Camera permission is required.

## Architecture

```
app/
  _layout.tsx       # expo-router root, dark stack
  index.tsx         # landing
  camera.tsx        # selfie capture
  analyzing.tsx     # scan animation + analysis pipeline
  result.tsx        # composed reading

src/
  theme/theme.ts          # palette, spacing, motion, typography
  types/index.ts          # ImageSignals, AuraTraits, AuraReading
  lib/
    imageAnalysis.ts      # URI -> ImageSignals
    traitMapping.ts       # ImageSignals -> AuraTraits
    readingGenerator.ts   # (signals, traits) -> AuraReading
    readingStore.ts       # in-memory hand-off between screens
  components/
    AuraOverlay.tsx       # SVG bloom + side washes + vignette
    ScanAnimation.tsx     # scanline + pulse during analysis
    ResultSection.tsx     # one card per zone
    PrimaryButton.tsx
    Wordmark.tsx
```

## Pipeline

1. **Capture** (`app/camera.tsx`) — front-facing photo via `expo-camera`.
2. **Analyze** (`src/lib/imageAnalysis.ts`) — resize the image to 24×24 PNG,
   profile the encoded byte stream, derive an `ImageSignals` record
   (brightness, warmth, saturation, contrast, smile, symmetry, pose, position,
   tilt). Same photo → same signals; different photos → meaningfully different
   signals. The function's return shape matches what a real face/vision model
   would also produce, so a swap-in is a single-file change.
3. **Map traits** (`src/lib/traitMapping.ts`) — five aura zone colors are
   chosen from a hand-tuned 3×3 warm/energy matrix; continuous descriptors
   (groundedness, expressiveness, etc.) and categorical ones (tempo, density,
   posture) are also derived.
4. **Generate reading** (`src/lib/readingGenerator.ts`) — deterministic
   xorshift RNG seeded from the signals picks phrases from per-bucket pools
   to assemble five sections plus a summary.
5. **Render** (`src/components/AuraOverlay.tsx`) — an SVG stack: dominant
   radial bloom → side washes → top wash → vignette → grain.

## Visual language

The reference aesthetic is a film polaroid bloom: one or two dominant colors
washing the frame, vignette falloff at the edges, and a faint grain — not a
chakra rainbow. The five anatomical zones still drive the layered palette,
but they read as a coherent painted field rather than separate stripes.

## Swapping in a real LLM

`generateReading(signals, traits)` is the entry point. To delegate the prose
to Claude or OpenAI, replace its body with a call that prompts on `traits`
(not `signals`) and parses a structured JSON response into `ReadingSection[]`
plus a summary. Everything else (visual, layout, sectioning) stays identical.

## Disclaimer

AuraLens generates an interpretive reading. It is not a medical, psychiatric,
or diagnostic tool.
