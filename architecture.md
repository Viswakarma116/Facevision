# FaceVision architecture and design

## Approved direction
A polished beginner-friendly project landing page for a real-time face-detection demo. The visitor explicitly starts camera access; camera frames are processed in the browser, never uploaded by the site.

## Design
- **Design movement:** Contemporary editorial technology, combining a calm studio-like canvas with instrument-panel details.
- **Core principles:** Make computer vision approachable; keep camera control explicit; show what is happening in real time; explain rather than mystify.
- **Color philosophy:** Ink-navy backgrounds suggest a focused workspace; luminous mint marks active detection and primary actions; warm paper white keeps explanations readable.
- **Layout paradigm:** Asymmetric editorial hero with a dominant headline and a floating instrumented camera panel, followed by a horizontal process narrative and practical project guide.
- **Signature elements:** Fine coordinate-grid texture, mint detection brackets, and small uppercase telemetry labels.
- **Interaction philosophy:** The user initiates camera access; start/stop are always clear; camera errors are explained in plain language; detection status and count remain visible.
- **Animation:** Restrained entrance fade/slide, gently drifting grid glow, and subtle detection-frame pulse; respect reduced-motion preferences.
- **Typography system:** Space Grotesk for expressive headlines; Inter for interface and body copy; compact monospaced telemetry labels.
- **Brand essence:** A clear, hands-on introduction to computer vision for curious beginners. Personality: precise, welcoming, inventive.
- **Brand voice:** Practical, curious, and plain-spoken. Examples: “A camera feed, a few lines of code, and a face detector at work.” “Your video stays in this tab.”
- **Wordmark & logo:** Custom reticle mark made from four cropped corner brackets around a small mint center point, paired with a geometric FaceVision wordmark.
- **Signature brand color:** Electric mint.

## Architecture
- Vite + React + TypeScript, using browser APIs only.
- Camera video is obtained with `navigator.mediaDevices.getUserMedia` after a button click.
- OpenCV.js and its Haar cascade XML are loaded by the browser for client-side face detection; no frame is sent to a server.
- Canvas overlays visualize detected rectangles over the video. The user can stop the stream at any time.
- The app serves the `/` route and a source-authored `public/manus-routes.json` manifest.
- No backend, database, login, or persistent camera data.


## Test-video source
The webcam demo also accepts a user-selected local video file. A hidden source video element plays the local object URL and supplies a MediaStream through `captureStream()` (or Firefox's `mozCaptureStream()`), which feeds the same visible preview and OpenCV detection loop as webcam input. Object URLs and media tracks are released when stopping or unmounting. No uploaded video is transmitted to a server.


## Detection overlays
Canvas overlays draw high-contrast corner brackets and a per-face label. Each label's percentage estimates temporal stability by matching the current rectangle to the prior frame using intersection-over-union; it rises as the location remains consistent and resets when a detection first appears or jumps. The UI identifies this as a stability estimate, not a calibrated probability or native classifier confidence.


## Performance metrics
The active video overlay reports the measured detection scan rate in FPS and the elapsed browser-side time per processed frame in milliseconds. The latency timer covers frame copy, grayscale/equalization, Haar detection, and rectangle score matching; it does not represent end-to-end camera capture latency or display/presentation delay.


## Session log export
Each successfully processed frame is retained in memory with an ISO timestamp, source kind, current measured FPS, processing latency, face count, and each face rectangle with its stability estimate. The client can export JSON (with score-interpretation metadata) or flattened CSV (one row per face, including zero-face frames). The log is capped at 10,000 frames, offers a clear action, and is generated/downloaded entirely in the browser without server persistence.


## Bundled sample clip
A 10-second, silent 640 × 360 H.264 face-detection clip is included at `public/sample-face.mp4`, based on Intel IoT DevKit's sample-videos repository under CC BY 4.0. A source and license link is shown in the UI and full attribution/modification details are in `SAMPLE-VIDEO-ATTRIBUTION.md`. The user can select it with one click; the browser plays it in the hidden source video element, captures a local MediaStream, and runs the existing client-side detection and logging pipeline.


## Self-hosted detection runtime
OpenCV.js and `haarcascade_frontalface_default.xml` are bundled under `public/vendor/` and loaded from same-origin paths. This avoids the demo's earlier dependency on browser access to jsDelivr and GitHub raw URLs; the OpenCV loader retains a 45-second initialization timeout and reports a refresh suggestion if initialization still fails. The bundled upstream OpenCV assets include their Apache 2.0 license notice.


## Creator identity
FaceVision remains the product wordmark. A separate D. Rohith personal signature appears in the header and footer, built from an original DR monogram and warm amber accent distinct from the FaceVision mint reticle. On small screens the lockup condenses while retaining the name and monogram.
