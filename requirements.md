# FaceVision requirements

FaceVision is a beginner-friendly project site inspired by a real-time webcam face-detection project. It introduces the project, explains Haar Cascade detection in accessible language, summarizes features and technologies, and gives setup guidance.

Visitors can start the webcam explicitly or select a local video file to test detection when no camera is available. The page requests camera permission only for webcam mode. In either mode, it displays the video and detected face boxes/count; visitors can stop detection. The video upload is local to the browser, is not sent to a server, and is not stored by the site. Errors such as denied camera permission, missing camera, unsupported file streaming, or detector loading problems are explained. The responsive page explains secure-context camera access requirements.


For each detection, draw a visible bounding box and face label with a score. The displayed score is explicitly described as a temporal-stability estimate, not a calibrated probability or the Haar classifier's native confidence.


During active detection, the video overlay shows frames processed per second (FPS) and per-frame browser-side processing latency in milliseconds.


Visitors can download the current in-browser session log as JSON or CSV. Each processed frame records a timestamp, source type, FPS, processing latency, face count, and detected face rectangles with temporal-stability scores. Downloads are generated locally; the log is bounded to the most recent 10,000 processed frames and can be cleared by the visitor.


The demo includes a bundled, credited sample face video that can be selected with one click to run the same detector without a camera or local upload, enabling frame-log and export testing.


The browser demo loads its OpenCV.js runtime and Haar Cascade model from same-origin bundled assets, so video testing does not require detector assets from third-party CDNs or GitHub at runtime.


The site keeps FaceVision as its product brand and presents a distinct D. Rohith personal identity in the header and footer, using a separate DR monogram and accent treatment.
