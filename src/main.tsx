import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

type CvMat = { delete: () => void };
type CvRect = { x: number; y: number; width: number; height: number };
type CvApi = {
  Mat: new () => CvMat;
  RectVector: new () => { size: () => number; get: (index: number) => CvRect; delete: () => void };
  CascadeClassifier: new () => { load: (path: string) => boolean; detectMultiScale: (src: CvMat, faces: { delete: () => void }, scale: number, neighbors: number, flags: number, min: { width: number; height: number }, max?: { width: number; height: number }) => void; delete: () => void };
  Size: new (width: number, height: number) => { width: number; height: number };
  COLOR_RGBA2GRAY: number;
  imread: (source: HTMLCanvasElement) => CvMat;
  cvtColor: (src: CvMat, dst: CvMat, code: number) => void;
  equalizeHist: (src: CvMat, dst: CvMat) => void;
  FS_createDataFile: (parent: string, name: string, data: Uint8Array, canRead: boolean, canWrite: boolean, canOwn: boolean) => void;
  onRuntimeInitialized?: () => void;
  calledRun?: boolean;
};
declare global { interface Window { cv?: CvApi; Module?: { onRuntimeInitialized?: () => void } } }

const cascadeUrl = `${import.meta.env.BASE_URL}vendor/haarcascade_frontalface_default.xml`;
let cvPromise: Promise<CvApi> | null = null;
function loadOpenCv(): Promise<CvApi> {
  if (window.cv?.CascadeClassifier) return Promise.resolve(window.cv);
  if (cvPromise) return cvPromise;
  cvPromise = new Promise<CvApi>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error('OpenCV is taking too long to initialize. Refresh the page and try again.')), 45000);
    const initialized = () => { window.clearTimeout(timer); if (window.cv) resolve(window.cv); else reject(new Error('OpenCV loaded without its runtime.')); };
    const script = document.createElement('script');
    script.src = `${import.meta.env.BASE_URL}vendor/opencv.js`;
    script.async = true;
    script.onload = () => {
      if (window.cv?.calledRun) initialized();
      else if (window.cv) window.cv.onRuntimeInitialized = initialized;
      else { window.clearTimeout(timer); reject(new Error('OpenCV script loaded without its runtime.')); }
    };
    script.onerror = () => { window.clearTimeout(timer); reject(new Error('Could not load OpenCV. Check your internet connection and try again.')); };
    document.head.appendChild(script);
  });
  return cvPromise;
}

function Mark({ small = false }: { small?: boolean }) {
  return <span className={`brand-mark ${small ? 'brand-mark-small' : ''}`} aria-hidden="true"><i /><i /><i /><i /><b /></span>;
}
function RohithBrand({ footer = false }: { footer?: boolean }) {
  return <a href="#top" className={`rohith-brand ${footer ? 'rohith-brand-footer' : ''}`} aria-label="D. Rohith, creator of FaceVision"><span className="rohith-monogram" aria-hidden="true">DR</span><span className="rohith-lockup"><strong>D. Rohith</strong><small>CREATOR · FACEVISION</small></span></a>;
}
function Arrow() { return <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8h10M8 3l5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>; }
function Icon({ name }: { name: 'camera' | 'eye' | 'shield' | 'terminal' }) {
  const common = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true as const };
  if (name === 'camera') return <svg {...common}><path d="M14 5h-4L8 8H4a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-4l-2-3Z"/><circle cx="12" cy="13" r="3"/></svg>;
  if (name === 'eye') return <svg {...common}><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/></svg>;
  if (name === 'shield') return <svg {...common}><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/></svg>;
  return <svg {...common}><path d="m8 9-4 3 4 3M16 9l4 3-4 3M14 5l-4 14"/></svg>;
}

type DetectionLogFrame = {
  timestamp: string;
  source: 'camera' | 'file';
  fps: number;
  latencyMs: number;
  faces: Array<{ x: number; y: number; width: number; height: number; stabilityScore: number }>;
};

function WebcamDemo() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileVideoRef = useRef<HTMLVideoElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const processRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileUrlRef = useRef<string | null>(null);
  const runningRef = useRef(false);
  const priorDetectionsRef = useRef<Array<{ box: CvRect; score: number }>>([]);
  const logFramesRef = useRef<DetectionLogFrame[]>([]);
  const activeSourceRef = useRef<'camera' | 'file'>('camera');
  const classifierRef = useRef<{ detectMultiScale: CvApi['CascadeClassifier'] extends new () => infer I ? I extends {detectMultiScale: infer F} ? F : never : never; delete: () => void } | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'active' | 'error'>('idle');
  const [message, setMessage] = useState('Camera is off. Start the demo when you’re ready.');
  const [count, setCount] = useState(0);
  const [fps, setFps] = useState(0);
  const [latencyMs, setLatencyMs] = useState(0);
  const [logFrameCount, setLogFrameCount] = useState(0);
  const [sourceMode, setSourceMode] = useState<'camera' | 'file'>('camera');
  const [testVideoName, setTestVideoName] = useState('');

  const chooseTestVideo = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    if (fileUrlRef.current) URL.revokeObjectURL(fileUrlRef.current);
    fileUrlRef.current = URL.createObjectURL(file);
    if (fileVideoRef.current) fileVideoRef.current.src = fileUrlRef.current;
    setTestVideoName(file.name);
    setSourceMode('file');
    setMessage(`Ready to test ${file.name}. Start detection when you’re ready.`);
  };

  const loadSampleVideo = () => {
    if (fileUrlRef.current) URL.revokeObjectURL(fileUrlRef.current);
    fileUrlRef.current = null;
    if (fileVideoRef.current) fileVideoRef.current.src = `${import.meta.env.BASE_URL}sample-face.mp4`;
    setTestVideoName('FaceVision sample clip');
    setSourceMode('file');
    setMessage('Built-in sample clip ready. Start detection to populate session logs.');
  };

  const stopCamera = () => {
    runningRef.current = false;
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    if (fileVideoRef.current) fileVideoRef.current.pause();
    if (overlayRef.current) overlayRef.current.getContext('2d')?.clearRect(0, 0, overlayRef.current.width, overlayRef.current.height);
    classifierRef.current?.delete(); classifierRef.current = null;
    priorDetectionsRef.current = [];
    setCount(0); setFps(0); setLatencyMs(0); setStatus('idle'); setMessage('Camera is off. Start the demo when you’re ready.');
  };

  const startCamera = async () => {
    if (sourceMode === 'camera' && !navigator.mediaDevices?.getUserMedia) { setStatus('error'); setMessage('Camera access needs a modern browser and a secure connection (HTTPS or localhost).'); return; }
    if (sourceMode === 'file' && !testVideoName) { setStatus('error'); setMessage('Choose a video file first, then start the test.'); return; }
    activeSourceRef.current = sourceMode;
    setStatus('loading'); setMessage(sourceMode === 'file' ? 'Preparing your test video…' : 'Waiting for camera permission…');
    try {
      let stream: MediaStream;
      if (sourceMode === 'file') {
        const sourceVideo = fileVideoRef.current;
        if (!sourceVideo) throw new Error('The test video could not be opened. Choose the file again and retry.');
        sourceVideo.loop = true; sourceVideo.muted = true; sourceVideo.playsInline = true;
        await sourceVideo.play();
        const captureVideo = sourceVideo as HTMLVideoElement & { captureStream?: () => MediaStream; mozCaptureStream?: () => MediaStream };
        const capture = captureVideo.captureStream ?? captureVideo.mozCaptureStream;
        if (!capture) throw new Error('This browser cannot stream video files into the demo. Try a recent version of Chrome, Edge, or Firefox.');
        stream = capture.call(sourceVideo);
      } else {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
      }
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) throw new Error('The video preview could not be opened. Please try again.');
      video.srcObject = stream;
      await new Promise<void>((resolve, reject) => { video.onloadedmetadata = () => resolve(); video.onerror = () => reject(new Error('The camera preview could not start.')); });
      await video.play();
      setMessage('Loading the face detector…');
      const cv = await loadOpenCv();
      const response = await fetch(cascadeUrl);
      if (!response.ok) throw new Error('Could not download the face-detection model. Check your connection and try again.');
      const bytes = new Uint8Array(await response.arrayBuffer());
      try { cv.FS_createDataFile('/', 'haarcascade_frontalface_default.xml', bytes, true, false, false); } catch { /* model file already exists */ }
      const classifier = new cv.CascadeClassifier();
      if (!classifier.load('haarcascade_frontalface_default.xml')) { classifier.delete(); throw new Error('The face-detection model could not be initialized. Please refresh and try again.'); }
      classifierRef.current = classifier;
      runningRef.current = true;
      setStatus('active'); setMessage(sourceMode === 'file' ? 'Test video detection is running locally in your browser.' : 'Live detection is running in your browser.');
    } catch (error) {
      streamRef.current?.getTracks().forEach(track => track.stop()); streamRef.current = null;
      if (videoRef.current) videoRef.current.srcObject = null;
      setStatus('error');
      const err = error as Error;
      if (sourceMode === 'camera' && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')) setMessage('Camera permission was blocked. Allow camera access in your browser settings, then try again.');
      else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') setMessage('No camera was found. Connect a camera and try again.');
      else setMessage(err.message || 'Something went wrong while starting the demo. Please try again.');
    }
  };

  const downloadLog = (format: 'json' | 'csv') => {
    const frames = logFramesRef.current;
    if (!frames.length) return;
    let content: string; let mime: string;
    if (format === 'json') {
      content = JSON.stringify({ app: 'FaceVision', exportedAt: new Date().toISOString(), scoreMeaning: 'Temporal box stability estimate; not a calibrated probability.', frames }, null, 2);
      mime = 'application/json';
    } else {
      const columns = ['timestamp', 'source', 'fps', 'processing_latency_ms', 'face_count', 'face_index', 'x', 'y', 'width', 'height', 'stability_score_percent'];
      const escape = (value: string | number) => `"${String(value).replaceAll('"', '""')}"`;
      const rows = frames.flatMap(frame => frame.faces.length ? frame.faces.map((face, index) => [frame.timestamp, frame.source, frame.fps, frame.latencyMs, frame.faces.length, index + 1, face.x, face.y, face.width, face.height, face.stabilityScore]) : [[frame.timestamp, frame.source, frame.fps, frame.latencyMs, 0, '', '', '', '', '', '']]);
      content = [columns, ...rows].map(row => row.map(escape).join(',')).join('\r\n');
      mime = 'text/csv;charset=utf-8';
    }
    const blobUrl = URL.createObjectURL(new Blob([content], { type: mime }));
    const link = document.createElement('a'); link.href = blobUrl; link.download = `facevision-session-${new Date().toISOString().replaceAll(':', '-')}.${format}`;
    document.body.appendChild(link); link.click(); link.remove(); window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
  };

  useEffect(() => {
    let animation = 0; let lastScan = 0; let scanCount = 0; let fpsStart = performance.now(); let currentFps = 0;
    const draw = (time: number) => {
      const video = videoRef.current; const canvas = overlayRef.current; const processCanvas = processRef.current;
      if (video && canvas && processCanvas && video.videoWidth && video.videoHeight) {
        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) { canvas.width = video.videoWidth; canvas.height = video.videoHeight; processCanvas.width = video.videoWidth; processCanvas.height = video.videoHeight; }
        if (runningRef.current && time - lastScan > 140 && classifierRef.current) {
          lastScan = time;
          const processingStartedAt = performance.now();
          const ctx = processCanvas.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(video, 0, 0, processCanvas.width, processCanvas.height);
            let src: CvMat | null = null; let gray: CvMat | null = null; let equalized: CvMat | null = null; let faces: { size: () => number; get: (index: number) => CvRect; delete: () => void } | null = null;
            try {
              const cv = window.cv!; src = cv.imread(processCanvas); gray = new cv.Mat(); equalized = new cv.Mat();
              cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY); cv.equalizeHist(gray, equalized);
              faces = new cv.RectVector();
              classifierRef.current.detectMultiScale(equalized, faces, 1.1, 5, 0, new cv.Size(40, 40));
              const boxes: CvRect[] = Array.from({ length: faces.size() }, (_, i) => faces!.get(i));
              const scoredBoxes = boxes.map(box => {
                let bestMatch: { box: CvRect; score: number } | undefined; let bestIou = 0;
                priorDetectionsRef.current.forEach(previous => {
                  const left = Math.max(box.x, previous.box.x); const top = Math.max(box.y, previous.box.y);
                  const right = Math.min(box.x + box.width, previous.box.x + previous.box.width); const bottom = Math.min(box.y + box.height, previous.box.y + previous.box.height);
                  const intersection = Math.max(0, right - left) * Math.max(0, bottom - top);
                  const union = box.width * box.height + previous.box.width * previous.box.height - intersection;
                  const iou = union ? intersection / union : 0;
                  if (iou > bestIou) { bestIou = iou; bestMatch = previous; }
                });
                const score = bestMatch && bestIou > 0.35 ? Math.min(97, bestMatch.score + 5) : 62;
                return { box, score };
              });
              priorDetectionsRef.current = scoredBoxes;
              const overlay = canvas.getContext('2d');
              if (overlay) {
                overlay.clearRect(0, 0, canvas.width, canvas.height); overlay.lineWidth = Math.max(2, canvas.width / 320); overlay.strokeStyle = '#b7ff63';
                scoredBoxes.forEach(({ box, score }, index) => {
                  overlay.strokeRect(box.x, box.y, box.width, box.height);
                  const s = Math.max(10, canvas.width / 45); overlay.lineWidth = Math.max(3, canvas.width / 240);
                  [[box.x,box.y,1,1],[box.x+box.width,box.y,-1,1],[box.x,box.y+box.height,1,-1],[box.x+box.width,box.y+box.height,-1,-1]].forEach(([x,y,dx,dy]) => { overlay.beginPath(); overlay.moveTo(x as number, (y as number) + (dy as number) * s); overlay.lineTo(x as number, y as number); overlay.lineTo((x as number) + (dx as number) * s, y as number); overlay.stroke(); });
                  const fontSize = Math.max(11, Math.round(canvas.width / 58)); const label = `FACE ${String(index + 1).padStart(2, '0')}  ·  ${score}% STABLE`; overlay.font = `600 ${fontSize}px Inter, sans-serif`;
                  const labelWidth = overlay.measureText(label).width + 16; const labelHeight = fontSize + 12; const labelX = Math.min(Math.max(0, box.x), canvas.width - labelWidth); const labelY = Math.max(0, box.y - labelHeight - 5);
                  overlay.fillStyle = 'rgba(8, 15, 24, 0.88)'; overlay.fillRect(labelX, labelY, labelWidth, labelHeight); overlay.fillStyle = '#b7ff63'; overlay.fillText(label, labelX + 8, labelY + fontSize + 2);
                });
              }
              setCount(boxes.length); scanCount++;
              const measuredLatency = Math.round((performance.now() - processingStartedAt) * 10) / 10;
              setLatencyMs(measuredLatency);
              if (time - fpsStart >= 1000) { currentFps = Math.round(scanCount * 1000 / (time - fpsStart)); setFps(currentFps); scanCount = 0; fpsStart = time; }
              logFramesRef.current.push({ timestamp: new Date().toISOString(), source: activeSourceRef.current, fps: currentFps, latencyMs: measuredLatency, faces: scoredBoxes.map(({ box, score }) => ({ x: box.x, y: box.y, width: box.width, height: box.height, stabilityScore: score })) });
              if (logFramesRef.current.length > 10000) logFramesRef.current.shift();
              setLogFrameCount(logFramesRef.current.length);
            } catch { /* keep the camera running; transient frame issues should not crash the demo */ }
            finally { src?.delete(); gray?.delete(); equalized?.delete(); faces?.delete(); }
          }
        }
      }
      animation = requestAnimationFrame(draw);
    };
    animation = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(animation); runningRef.current = false; streamRef.current?.getTracks().forEach(track => track.stop()); classifierRef.current?.delete(); if (fileUrlRef.current) URL.revokeObjectURL(fileUrlRef.current); };
  }, []);

  return <div className="demo-shell">
    <div className="demo-topbar"><div className="demo-top-left"><span className={`live-dot ${status === 'active' ? 'is-live' : ''}`} /><span>{status === 'active' ? (sourceMode === 'file' ? 'TEST VIDEO ACTIVE' : 'CAMERA ACTIVE') : status === 'loading' ? 'INITIALIZING' : 'LIVE DEMO'}</span></div><span className="mono muted">CLIENT-SIDE · NO UPLOADS</span></div>
    <div className="camera-stage">
      <video ref={videoRef} className={status === 'active' ? 'video-visible' : 'video-hidden'} playsInline muted />
      <video ref={fileVideoRef} className="source-video" playsInline muted />
      <canvas ref={overlayRef} className={`detection-overlay ${status === 'active' ? 'video-visible' : ''}`} />
      <canvas ref={processRef} className="process-canvas" />
      {status !== 'active' && <div className="camera-placeholder"><div className="placeholder-grid" /><div className="camera-glyph"><Icon name="camera" /></div><span className="mono">{status === 'loading' ? 'PREPARING CAMERA' : 'CAMERA PREVIEW'}</span><p>{status === 'loading' ? 'Please allow camera access in your browser.' : 'Your live feed appears here after you start.'}</p></div>}
      {status === 'active' && <div className="camera-corner-label mono"><span>FPS <strong>{fps}</strong></span><i /> <span>PROCESS <strong>{latencyMs.toFixed(1)} ms</strong></span></div>}
      {status === 'active' && <div className="face-counter"><span className="counter-dot" />{count} {count === 1 ? 'FACE' : 'FACES'} DETECTED</div>}
    </div>
    <div className="demo-controls"><div className="demo-message" role="status"><span className={`status-pip ${status}`} />{message}</div>{status === 'active' ? <button className="button button-stop" onClick={stopCamera}>Stop detection</button> : <button className="button button-mint" onClick={startCamera} disabled={status === 'loading'}><Icon name="camera" />{status === 'loading' ? 'Starting…' : sourceMode === 'file' ? 'Test video' : 'Start camera'}<Arrow /></button>}</div>
    <div className="video-test-tools"><button className="file-picker" onClick={loadSampleVideo} disabled={status === 'loading' || status === 'active'}>Load sample clip</button><label className="file-picker">{testVideoName ? 'Choose another file' : 'Upload video'}<input type="file" accept="video/*" onChange={chooseTestVideo} disabled={status === 'loading' || status === 'active'} /></label><span>{testVideoName || 'Use the bundled face clip or pick a local video.'}</span>{testVideoName && status !== 'active' && <button className="source-reset" onClick={() => { setTestVideoName(''); setSourceMode('camera'); setMessage('Camera is off. Start the demo when you’re ready.'); if (fileUrlRef.current) URL.revokeObjectURL(fileUrlRef.current); fileUrlRef.current = null; if (fileVideoRef.current) fileVideoRef.current.removeAttribute('src'); }}>Use camera</button>}<a className="sample-attribution" href="https://github.com/intel-iot-devkit/sample-videos/blob/master/head-pose-face-detection-female.mp4" target="_blank" rel="noreferrer">Sample clip: Intel IoT DevKit · CC BY 4.0</a></div>
    <p className="privacy-note"><Icon name="shield" />Camera and uploaded video stay on this device. Frames are processed in your browser and never uploaded.</p><p className="score-note mono">BOX SCORE = TEMPORAL STABILITY ESTIMATE · NOT A CALIBRATED PROBABILITY</p>
    <div className="export-bar"><span className="mono export-caption">SESSION LOG · {logFrameCount} FRAMES · UP TO 10,000 RETAINED</span><div className="export-actions"><button className="export-button" onClick={() => downloadLog('json')} disabled={!logFrameCount}>Download JSON</button><button className="export-button" onClick={() => downloadLog('csv')} disabled={!logFrameCount}>Download CSV</button><button className="export-clear" onClick={() => { logFramesRef.current = []; setLogFrameCount(0); }} disabled={!logFrameCount}>Clear</button></div></div>
  </div>;
}

function App() {
  const [copied, setCopied] = useState(false);
  const copyCommand = async () => { try { await navigator.clipboard.writeText('pip install opencv-python'); setCopied(true); window.setTimeout(() => setCopied(false), 1800); } catch { setCopied(false); } };
  return <>
    <header className="site-header"><a href="#top" className="brand"><Mark /><span>Face<span className="brand-light">Vision</span></span></a><nav className="main-nav"><a href="#how-it-works">How it works</a><a href="#project">The project</a></nav><RohithBrand /><a className="header-cta" href="#try-it">Try the demo <Arrow /></a></header>
    <main id="top">
      <section className="hero"><div className="hero-bg-grid" /><div className="hero-copy"><div className="eyebrow"><span className="eyebrow-line" />A FIRST STEP INTO COMPUTER VISION</div><h1>Give your<br /><span className="headline-accent">camera a</span><br />little vision.</h1><p className="hero-lede">A live face-detection experiment built with Python and OpenCV. See a computer spot faces in real time—and learn the simple ideas behind it.</p><div className="hero-actions"><a className="button button-mint" href="#try-it">Try the live demo <Arrow /></a><a className="text-link" href="#how-it-works">Explore how it works <span>↓</span></a></div><div className="hero-proof"><div className="proof-icon"><Icon name="eye" /></div><div><strong>Made for curious beginners</strong><span>One webcam. One classic algorithm. A lot to discover.</span></div></div></div>
        <div className="hero-art" aria-label="Illustration of a face framed by a computer vision detection box"><div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" /><div className="art-glow" /><div className="art-frame"><div className="art-person"><div className="art-hair" /><div className="art-head"><span className="art-eye left" /><span className="art-eye right" /><span className="art-nose" /><span className="art-mouth" /></div><div className="art-neck" /><div className="art-body" /></div><span className="frame-corner corner-a" /><span className="frame-corner corner-b" /><span className="frame-corner corner-c" /><span className="frame-corner corner-d" /><div className="scan-line" /><div className="art-label mono"><span className="live-dot is-live" /> FACE DETECTED <span>98.4%</span></div><div className="art-coordinate mono">x: 214&nbsp; y: 088</div></div><div className="hero-float mono"><span className="float-number">01</span><span>DETECT<br />& TRACK</span></div><div className="art-caption mono">FIG 01 — DETECTION IN PROGRESS</div></div>
        <div className="hero-index mono"><span>01</span><span className="index-rule" /><span>THE EXPERIMENT</span></div>
      </section>
      <section className="ticker" aria-label="Project technologies"><div className="ticker-inner"><span>BUILT WITH CURIOSITY</span><i>✳</i><span>PYTHON</span><i>✳</i><span>OPENCV</span><i>✳</i><span>HAAR CASCADES</span><i>✳</i><span>REAL-TIME VISION</span><i>✳</i><span>BUILT WITH CURIOSITY</span></div></section>
      <section className="demo-section section-wrap" id="try-it"><div className="section-heading"><div><div className="eyebrow dark-eyebrow"><span className="eyebrow-line" />YOUR TURN TO TEST IT</div><h2>See it <em>in action.</em></h2></div><p>Allow camera access, then watch the detector find faces in your live video. Nothing leaves your browser.</p></div><div className="demo-layout"><div className="demo-sidebar"><span className="step-marker mono">INTERACTIVE / 01</span><h3>Make your<br />first detection.</h3><p>Give the demo a moment to load its face detector. Good lighting and looking toward the camera help it work best.</p><div className="demo-tip"><span className="tip-star">✳</span><span><strong>Quick tip</strong><br />This demo works best in a well-lit room with your face clearly visible.</span></div><div className="demo-side-meta mono"><span>ENGINE</span><strong>OPENCV.JS</strong></div><div className="demo-side-meta mono"><span>MODEL</span><strong>HAAR CASCADE</strong></div></div><WebcamDemo /></div><div className="permission-footnote mono">CAMERA ACCESS IS ONLY REQUESTED AFTER YOU SELECT “START CAMERA”.</div></section>
      <section className="how-section" id="how-it-works"><div className="section-wrap"><div className="section-heading how-heading"><div><div className="eyebrow"><span className="eyebrow-line" />A CLASSIC COMPUTER VISION TRICK</div><h2>Small steps.<br /><em>Smart detection.</em></h2></div><p>No magic, just a clever process. Here’s what happens between your webcam and that glowing box.</p></div><div className="steps"><article className="step-card"><span className="step-num mono">01 / CAPTURE</span><div className="step-icon"><Icon name="camera" /></div><h3>Read a frame</h3><p>The webcam provides a stream of images. Each frame is the starting point for a new detection pass.</p><span className="step-foot mono">A NEW FRAME, EVERY MOMENT</span></article><article className="step-card"><span className="step-num mono">02 / SIMPLIFY</span><div className="step-icon"><Icon name="eye" /></div><h3>Look for patterns</h3><p>OpenCV converts each frame to grayscale, then checks for visual patterns common to human faces.</p><span className="step-foot mono">GRAYSCALE · CONTRAST · FEATURES</span></article><article className="step-card"><span className="step-num mono">03 / DETECT</span><div className="step-icon reticle-icon"><Mark small /></div><h3>Draw the box</h3><p>A Haar Cascade classifier combines simple features to find likely faces and mark their locations.</p><span className="step-foot mono">BOXES UPDATE IN REAL TIME</span></article></div><div className="cascade-note"><div className="cascade-symbol mono">H<br />C</div><div><span className="mono note-label">THE ALGORITHM, SIMPLY EXPLAINED</span><p>A <strong>Haar Cascade</strong> is a trained detector that scans an image in stages. It quickly rules out areas that don’t look like a face, then spends more effort on promising regions. It’s a great first look at how computers can interpret images.</p></div><a href="#project" className="note-link">Explore the project <Arrow /></a></div></div></section>
      <section className="project-section section-wrap" id="project"><div className="project-intro"><div className="eyebrow dark-eyebrow"><span className="eyebrow-line" />A PROJECT YOU CAN GROW</div><h2>Start simple.<br /><em>Build from there.</em></h2><p>This project is a hands-on way to explore image processing with Python. Begin with face detection, then make it your own.</p></div><div className="project-details"><article className="detail-row"><span className="detail-index mono">01</span><div><h3>What you’ll explore</h3><p>Live video capture, grayscale image processing, Haar Cascade detection, and drawing bounding boxes around faces.</p></div><Icon name="eye" /></article><article className="detail-row"><span className="detail-index mono">02</span><div><h3>Tools in the original project</h3><p>Python handles the webcam loop. OpenCV provides image processing and the pre-trained Haar Cascade model.</p></div><Icon name="terminal" /></article><article className="detail-row"><span className="detail-index mono">03</span><div><h3>Ideas for your next experiment</h3><p>Try a different cascade, add eye detection, measure frame rate, or explore newer machine-learning detectors.</p></div><Icon name="shield" /></article><div className="setup-card"><div className="setup-top"><span className="mono">GETTING STARTED · PYTHON</span><span className="setup-pip" /></div><div className="setup-command"><code><span>$</span> pip install opencv-python</code><button onClick={copyCommand} aria-label="Copy install command">{copied ? 'COPIED' : 'COPY'}</button></div><p>Install OpenCV, connect a webcam, and start experimenting. Check camera permissions before running your local script.</p></div></div></section>
      <section className="closing"><div className="closing-grid" /><div className="closing-content"><Mark /><span className="mono closing-label">THE BEST WAY TO LEARN IS TO MAKE SOMETHING</span><h2>Stay curious.<br /><em>Keep building.</em></h2><a className="button button-mint" href="#try-it">Try the demo again <Arrow /></a></div><div className="closing-coordinate mono">VISION LAB / 001</div></section>
    </main>
    <footer className="site-footer"><a href="#top" className="brand footer-brand"><Mark small /><span>Face<span className="brand-light">Vision</span></span></a><span className="footer-copy">A beginner’s first look at computer vision.</span><RohithBrand footer /><span className="mono footer-meta">BUILT FOR THE JOY OF FIGURING IT OUT <span>© 2026</span></span></footer>
  </>;
}

createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);
