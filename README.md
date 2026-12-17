# FaceVision

FaceVision is a beginner-friendly face-detection demo and learning project. Its website lets you try face detection in the browser, explore how Haar Cascades work, and see how the project can be extended.

**Product:** FaceVision  
**Creator identity:** D. Rohith

## Features

- Run face detection using your webcam or a local video file.
- Load the bundled sample clip to test without a camera.
- See detected face boxes, a face count, FPS, and per-frame processing latency.
- Download the current session log as JSON or CSV, or clear it. Logs retain up to the most recent 10,000 processed frames.
- View a temporal-stability score alongside each detected face. This is a tracking heuristic—not a calibrated probability or the Haar classifier's native confidence.
- Use the detector without loading OpenCV.js or the Haar Cascade from a third-party CDN; both are bundled with the site.

## Privacy and browser requirements

Detection runs in the browser. Camera access is requested only when you start camera mode; local and bundled video are processed on your device. The demo does not upload camera frames or selected video files to an application server. Session logs are also generated in the browser and are downloaded only when you choose an export format.

Webcam access requires a modern browser and a secure context, such as HTTPS or `localhost`, plus camera permission. Testing video files uses the browser's `captureStream()` support; the app displays an error if the browser cannot stream the selected file into the detector.

## Run locally

Requirements: Node.js and pnpm. The project pins pnpm `10.12.1` in `package.json`.

```bash
pnpm install
pnpm dev
```

Vite prints the local development URL when the server starts. To create and preview a production build:

```bash
pnpm build
pnpm preview
```

The build script runs the TypeScript project build and Vite production build.

## Technology

- React 19
- TypeScript 5
- Vite 6
- OpenCV.js and the bundled Haar Cascade model for browser-side detection

The landing page introduces the original Python/OpenCV computer-vision concepts, while the interactive website demo itself uses OpenCV.js in the browser.

## Project structure

- `src/` — React application and styles
- `public/vendor/` — bundled OpenCV.js runtime, Haar Cascade model, and OpenCV license notice
- `public/sample-face.mp4` — bundled test clip
- `SAMPLE-VIDEO-ATTRIBUTION.md` — source, adaptation details, and sample-video license attribution
- `requirements.md` and `architecture.md` — product requirements and architecture notes

## Sample video and third-party notices

The bundled sample video is adapted from Intel IoT DevKit's [`head-pose-face-detection-female.mp4`](https://github.com/intel-iot-devkit/sample-videos/blob/master/head-pose-face-detection-female.mp4), identified by its source repository as **CC BY 4.0**. The clip was trimmed and re-encoded for this demo. See [`SAMPLE-VIDEO-ATTRIBUTION.md`](SAMPLE-VIDEO-ATTRIBUTION.md) for details and the license link.

The bundled OpenCV.js distribution includes its license notice at [`public/vendor/LICENSE-opencv.txt`](public/vendor/LICENSE-opencv.txt). The Haar Cascade model is also bundled locally.

No project-wide license is declared in this repository; do not assume that the whole project is open source under the sample clip's license.
