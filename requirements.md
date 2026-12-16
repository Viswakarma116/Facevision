# FaceVision requirements

FaceVision is a beginner-friendly project site inspired by a real-time webcam face-detection project. It introduces the project, explains Haar Cascade detection in accessible language, summarizes features and technologies, and gives setup guidance.

Visitors can start the webcam explicitly or select a local video file to test detection when no camera is available. The page requests camera permission only for webcam mode. In either mode, it displays the video and detected face boxes/count; visitors can stop detection. The video upload is local to the browser, is not sent to a server, and is not stored by the site. Errors such as denied camera permission, missing camera, unsupported file streaming, or detector loading problems are explained. The responsive page explains secure-context camera access requirements.


For each detection, draw a visible bounding box and face label with a score. The displayed score is explicitly described as a temporal-stability estimate, not a calibrated probability or the Haar classifier's native confidence.


During active detection, the video overlay shows frames processed per second (FPS) and per-frame browser-side processing latency in milliseconds.
