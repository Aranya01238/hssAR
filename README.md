# Lifeguard AR

Lifeguard AR is a React + TypeScript web app that provides emergency guidance flows with a focus on CPR support.
The CPR mode uses a live camera feed, MediaPipe pose detection, and cadence tracking to estimate compression rhythm and provide real-time feedback.

## Features

- Multi-step emergency experience: Home, triage, and mode-specific guidance
- CPR assistance with:
- Live camera overlay
- Pose-based chest tracking
- Compression count and BPM estimation
- Target tempo feedback for 100-120 BPM
- Metronome and optional haptic/audio cues
- Modern component stack built with Tailwind CSS and Radix UI primitives
- Routing, notifications, and data provider scaffolding for future expansion

## Tech Stack

- Vite
- React 18
- TypeScript
- Tailwind CSS
- Radix UI + shadcn-style component system
- React Router
- TanStack Query
- MediaPipe Tasks Vision (`@mediapipe/tasks-vision`)
- Vitest + Testing Library

## Requirements

- Node.js 18+
- npm, pnpm, or bun (project contains a `bun.lockb`)
- A browser with camera access (Chrome/Edge recommended for best MediaPipe support)
- HTTPS or localhost for camera permission in development/preview

## Getting Started

1. Install dependencies:

```bash
npm install
```

2. Start the development server:

```bash
npm run dev
```

3. Open the app in your browser (typically `http://localhost:5173`).

4. Allow camera access when prompted to use CPR mode.

## Available Scripts

- `npm run dev` - Start Vite dev server
- `npm run build` - Production build
- `npm run build:dev` - Development-mode build
- `npm run preview` - Preview production build locally
- `npm run lint` - Run ESLint
- `npm run test` - Run tests once with Vitest
- `npm run test:watch` - Run Vitest in watch mode

## Project Structure

```text
src/
	App.tsx                 # App providers + route declarations
	main.tsx                # React entrypoint
	pages/
		Index.tsx             # Main view state controller
		NotFound.tsx
	components/
		Home.tsx
		Triage.tsx
		CprMode.tsx           # CPR guidance UI + cadence feedback
		CameraFeed.tsx        # getUserMedia camera stream handling
		EmergencyModes.tsx    # Choking / Stroke / Bleeding modes
		EmergencyShell.tsx
		ui/                   # Reusable UI components (Radix/shadcn)
	hooks/
		usePoseDetection.ts   # MediaPipe Pose Landmarker inference loop
		useCompressionTracker.ts # Compression detection + BPM logic
		use-mobile.tsx
		use-toast.ts
	test/
		setup.ts              # Vitest test setup
		example.test.ts
```

## How CPR Detection Works (High Level)

1. Camera stream is attached to a video element.
2. `usePoseDetection` runs MediaPipe Pose Landmarker per animation frame.
3. Chest landmark position is computed from shoulder landmarks.
4. `useCompressionTracker` smooths movement, detects compressions, and estimates BPM.
5. UI renders feedback status (slow/good/fast), count, and rhythm prompts.

This is guidance software and not a medical device.

## Testing

- Test runner: Vitest
- Environment: jsdom
- Setup file: `src/test/setup.ts`
- Test pattern: `src/**/*.{test,spec}.{ts,tsx}`

Run tests:

```bash
npm run test
```

## Linting

```bash
npm run lint
```

## Build and Preview

```bash
npm run build
npm run preview
```

## Troubleshooting

- Camera does not start:
- Confirm browser camera permission is granted.
- Use localhost or HTTPS.
- Ensure no other app exclusively locks the camera.
- Pose detection fails to load:
- Check internet access (MediaPipe assets are loaded from CDN URLs).
- Try a Chromium-based browser with hardware acceleration enabled.
- Low CPR tracking quality:
- Keep upper body visible and centered.
- Improve lighting and reduce motion blur.
- Position camera so torso and shoulders are clearly in frame.

## Safety Note

Lifeguard AR is educational and assistive software only. It does not replace professional medical training, certification, or emergency services.
