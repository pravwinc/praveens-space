import React, { useEffect, useRef, useState } from 'react';
import { Box, Typography, Button, Paper, Slider, IconButton, Stack, Grid, CircularProgress, TextField, ToggleButton, ToggleButtonGroup, Alert } from '@mui/material';
import {
    Brush as BrushIcon,
    Undo as UndoIcon,
    Redo as RedoIcon,
    Delete as DeleteIcon,
    PanTool as HandIcon,
    Menu as MenuIcon,
    Close as CloseIcon,
    CoPresent as BlackboardIcon,
    Mouse as MouseIcon,
    CropSquare as RectIcon,
    RadioButtonUnchecked as CircleIcon,
    ShowChart as LineIcon,
    TextFields as TextIcon,
    PresentToAll as WhiteboardIcon,
    Videocam as CameraIcon,
    Download as DownloadIcon,
    FiberManualRecord as RecordIcon,
    Stop as StopIcon
} from '@mui/icons-material';

const AirSketch = () => {
    const videoRef = useRef(null);
    const camCanvasRef = useRef(null);
    const drawCanvasRef = useRef(null);
    const overlayRef = useRef(null);
    const containerRef = useRef(null);
    const [loading, setLoading] = useState(true);
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [status, setStatus] = useState({ camera: false, hand: false, drawing: false, interacting: false });

    // Config State
    const [inputMode, setInputMode] = useState('hands'); // 'hands', 'mouse'
    const [canvasMode, setCanvasMode] = useState('camera'); // 'camera', 'blackboard', 'whiteboard'
    const [tool, setTool] = useState('pen'); // 'pen', 'eraser', 'rect', 'circle', 'line', 'text'
    const [thickness, setThickness] = useState(6);
    const [color, setColor] = useState('#8b7dff');
    const [mirror] = useState(true);
    const [showLm] = useState(false);
    const [smooth] = useState(true);
    const [pressure] = useState(true);
    const [saveBg, setSaveBg] = useState(true);
    const [cursorPos, setCursorPos] = useState({ x: -100, y: -100 });
    const [recording, setRecording] = useState(false);

    // Export Refs
    const mediaRecorderRef = useRef(null);
    const recordedChunksRef = useRef([]);
    const rafRef = useRef(null);

    // Text Entry State
    const [textInput, setTextInput] = useState(null); // {x, y, text, color, size}
    const textInputRef = useRef(null);

    // Logic Vars
    const contextRef = useRef({});
    const strokesRef = useRef([]);
    const redoStackRef = useRef([]);
    const currentStrokeRef = useRef(null);
    const clickDebounceRef = useRef(0);
    const stateRef = useRef({
        tool: 'pen',
        color: '#8b7dff',
        baseThickness: 6,
        mirror: true,
        smooth: true,
        pressure: true,
        canvasMode: 'camera',
        inputMode: 'hands',
        sidebarOpen: true
    });

    const sidebarRef = useRef(null);

    // Sync state
    useEffect(() => {
        stateRef.current = {
            tool, color, baseThickness: thickness, mirror, showLm,
            smooth, pressure, canvasMode, inputMode, sidebarOpen
        };
        // Redraw when mode changes to update background immediately
        redraw();

        // Handle fullscreen resizing
        fitCanvases();
        const timeout = setTimeout(fitCanvases, 50);
        return () => clearTimeout(timeout);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tool, color, thickness, mirror, showLm, smooth, pressure, canvasMode, inputMode, sidebarOpen]);

    // Initialize MediaPipe
    useEffect(() => {
        let mounted = true;
        let cameraInstance = null;
        let handsInstance = null;

        const loadScript = (src) => {
            return new Promise((resolve, reject) => {
                if (document.querySelector(`script[src="${src}"]`)) { resolve(); return; }
                const s = document.createElement('script');
                s.src = src;
                s.onload = resolve;
                s.onerror = reject;
                document.body.appendChild(s);
            });
        };

        const init = async () => {
            try {
                await Promise.all([
                    loadScript("https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.js"),
                    loadScript("https://cdn.jsdelivr.net/npm/@mediapipe/drawing_utils/drawing_utils.js"),
                    loadScript("https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js")
                ]);

                if (!mounted) return;

                const video = videoRef.current;
                const camCanvas = camCanvasRef.current;
                const drawCanvas = drawCanvasRef.current;
                const overlay = overlayRef.current;

                if (!camCanvas || !drawCanvas || !overlay || !video) return;

                contextRef.current.ctxCam = camCanvas.getContext('2d');
                contextRef.current.ctxDraw = drawCanvas.getContext('2d');
                contextRef.current.ctxOverlay = overlay.getContext('2d');

                fitCanvases();
                window.addEventListener('resize', fitCanvases);

                const Hands = window.Hands;
                const Camera = window.Camera;

                const hands = new Hands({ locateFile: (f) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${f}` });
                hands.setOptions({ maxNumHands: 1, modelComplexity: 1, minDetectionConfidence: 0.7, minTrackingConfidence: 0.7 });
                hands.onResults(onResults);
                handsInstance = hands;

                cameraInstance = new Camera(video, {
                    onFrame: async () => {
                        if (mounted && video && stateRef.current.inputMode === 'hands') {
                            await hands.send({ image: video });
                        } else if (mounted && video) {
                            // If mouse mode, just draw camera frame manually 
                            drawCameraFrameOnly(video);
                        }
                    },
                    width: 1280, height: 720
                });

                await cameraInstance.start();
                if (mounted) {
                    contextRef.current.camera = cameraInstance;
                    setStatus(prev => ({ ...prev, camera: true }));
                    setLoading(false);
                }

            } catch (err) {
                console.error("Failed to init MediaPipe", err);
                if (mounted) setLoading(false);
            }
        };

        init();

        return () => {
            mounted = false;
            window.removeEventListener('resize', fitCanvases);
            if (cameraInstance) {
                try {
                    cameraInstance.stop();
                    const stream = videoRef.current?.srcObject;
                    if (stream) stream.getTracks().forEach(t => t.stop());
                } catch (e) {
                    console.error("Error cleaning up", e);
                }
            }
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const fitCanvases = () => {
        if (!containerRef.current) return;
        const w = containerRef.current.clientWidth;
        const h = containerRef.current.clientHeight;
        const dpr = window.devicePixelRatio || 1;

        [camCanvasRef.current, drawCanvasRef.current, overlayRef.current].forEach(c => {
            if (c) {
                const ctx = c.getContext('2d');
                c.width = w * dpr;
                c.height = h * dpr;
                c.style.width = w + 'px';
                c.style.height = h + 'px';
                ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            }
        });
        redraw();
    };

    const drawCameraFrameOnly = (video) => {
        const { ctxCam } = contextRef.current;
        const canvas = camCanvasRef.current;
        const { mirror, canvasMode } = stateRef.current;
        if (!canvas || !ctxCam) return;

        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctxCam.save();
        ctxCam.clearRect(0, 0, w, h);

        if (canvasMode !== 'camera') {
            drawBackground(ctxCam, w, h, canvasMode);
            // PIP
            const pipW = w / 4; const pipH = (pipW * 9) / 16;
            const pipX = 20; const pipY = h - pipH - 20;
            ctxCam.save();
            ctxCam.beginPath(); ctxCam.rect(pipX, pipY, pipW, pipH); ctxCam.clip();
            if (mirror) {
                ctxCam.translate(pipX + pipW, pipY);
                ctxCam.scale(-1, 1);
                ctxCam.drawImage(video, 0, 0, pipW, pipH);
            } else {
                ctxCam.drawImage(video, pipX, pipY, pipW, pipH);
            }
            ctxCam.restore();
            // Border
            ctxCam.strokeStyle = '#5bd4bf'; ctxCam.lineWidth = 2; ctxCam.strokeRect(pipX, pipY, pipW, pipH);

        } else {
            if (mirror) {
                ctxCam.translate(w, 0);
                ctxCam.scale(-1, 1);
            }
            ctxCam.drawImage(video, 0, 0, w, h);
        }
        ctxCam.restore();
    };

    const drawBackground = (ctx, w, h, mode) => {
        if (mode === 'blackboard') {
            ctx.fillStyle = '#1e272e';
            ctx.fillRect(0, 0, w, h);
        } else if (mode === 'whiteboard') {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, w, h);
        }
    };

    // --- Rendering ---
    const redraw = () => {
        const ctx = contextRef.current.ctxDraw;
        const canvas = drawCanvasRef.current;
        if (!ctx || !canvas) return;

        ctx.clearRect(0, 0, canvas.width / (window.devicePixelRatio || 1), canvas.height / (window.devicePixelRatio || 1));

        for (const s of strokesRef.current) renderStroke(s);
        if (currentStrokeRef.current) renderStroke(currentStrokeRef.current);
    };

    const renderStroke = (s) => {
        const ctx = contextRef.current.ctxDraw;
        ctx.save();

        const isEraser = s.mode === 'eraser';
        if (isEraser) {
            ctx.globalCompositeOperation = 'destination-out';
            ctx.strokeStyle = 'rgba(0,0,0,1)';
        } else {
            ctx.globalCompositeOperation = 'source-over';
            ctx.strokeStyle = s.color;
            ctx.fillStyle = s.color;
            if (s.isChalk) {
                ctx.shadowBlur = 4;
                ctx.shadowColor = s.color;
            }
        }

        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = s.base || 6;

        if (s.mode === 'text') {
            ctx.font = `${s.base * 4}px "Inter", sans-serif`;
            ctx.fillText(s.text, s.points[0].x, s.points[0].y);
        } else if (s.mode === 'rect') {
            const start = s.points[0];
            const end = s.points[s.points.length - 1];
            ctx.beginPath();
            ctx.rect(start.x, start.y, end.x - start.x, end.y - start.y);
            ctx.stroke();
        } else if (s.mode === 'circle') {
            const start = s.points[0];
            const end = s.points[s.points.length - 1];
            const radius = Math.sqrt(Math.pow(end.x - start.x, 2) + Math.pow(end.y - start.y, 2));
            ctx.beginPath();
            ctx.arc(start.x, start.y, radius, 0, 2 * Math.PI);
            ctx.stroke();
        } else if (s.mode === 'line') {
            const start = s.points[0];
            const end = s.points[s.points.length - 1];
            ctx.beginPath();
            ctx.moveTo(start.x, start.y);
            ctx.lineTo(end.x, end.y);
            ctx.stroke();
        } else {
            // Freehand (or eraser)
            if (s.points.length > 0) {
                ctx.beginPath();
                let p0 = s.points[0];
                ctx.moveTo(p0.x, p0.y);

                for (let i = 1; i < s.points.length; i++) {
                    const p1 = s.points[i];
                    if (!isEraser && s.points[i].w) {
                        // Variable width for pressure (simplified)
                        ctx.lineWidth = (s.base || 6) * p1.w;
                    }
                    ctx.lineTo(p1.x, p1.y);
                    ctx.stroke();
                    ctx.beginPath();
                    ctx.moveTo(p1.x, p1.y);
                }
            }
        }
        ctx.restore();
    };

    // --- Inputs ---

    // Mouse / Touch Handlers
    const handlePointerDown = (e) => {
        if (stateRef.current.inputMode !== 'mouse') return;
        const rect = containerRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        if (textInput) {
            commitText();
            return;
        }

        if (stateRef.current.tool === 'text') {
            setTextInput({ x, y, text: '', color: stateRef.current.color, size: stateRef.current.baseThickness });
            return;
        }

        startStroke(x, y, 1);
    };

    const handlePointerMove = (e) => {
        if (stateRef.current.inputMode !== 'mouse') return;
        const rect = containerRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        setCursorPos({ x, y });

        if (currentStrokeRef.current) {
            continueStroke(x, y, 1);
            if (['rect', 'circle', 'line'].includes(stateRef.current.tool)) {
                // For shapes, we need to clear and redraw everything plus the preview
                redraw();
            }
        }
    };

    const handlePointerUp = (e) => {
        if (stateRef.current.inputMode !== 'mouse') return;
        endStroke();
    };

    // Text Handling
    const commitText = () => {
        if (!textInput || !textInput.text.trim()) {
            setTextInput(null);
            return;
        }

        strokesRef.current.push({
            mode: 'text',
            text: textInput.text,
            color: textInput.color,
            base: textInput.size,
            points: [{ x: textInput.x, y: textInput.y }]
        });
        setTextInput(null);
        redraw();
    };


    // MediaPipe Handlers
    let smoothPrev = null;
    let drawingActive = false;
    let lastPt = null;

    const onResults = (results) => {
        const { ctxCam, ctxOverlay } = contextRef.current;
        const { mirror, showLm, smooth: doSmooth, pressure: doPressure, color: currColor, canvasMode: cMode } = stateRef.current;
        const canvas = camCanvasRef.current;
        if (!canvas || !ctxCam) return;
        const w = canvas.clientWidth, h = canvas.clientHeight;

        // 1. Draw Camera / Background
        ctxCam.save();
        ctxCam.clearRect(0, 0, w, h);

        if (cMode !== 'camera') {
            drawBackground(ctxCam, w, h, cMode);
            // PiP
            const pipW = w / 4; const pipH = (pipW * 9) / 16;
            const pipX = 20; const pipY = h - pipH - 20;
            ctxCam.strokeStyle = '#5bd4bf'; ctxCam.lineWidth = 2; ctxCam.strokeRect(pipX, pipY, pipW, pipH);
            ctxCam.save();
            ctxCam.beginPath(); ctxCam.rect(pipX, pipY, pipW, pipH); ctxCam.clip();
            if (mirror) {
                ctxCam.translate(pipX + pipW, pipY); ctxCam.scale(-1, 1); ctxCam.drawImage(results.image, 0, 0, pipW, pipH);
            } else {
                ctxCam.drawImage(results.image, pipX, pipY, pipW, pipH);
            }
            ctxCam.restore();

        } else {
            if (mirror) {
                ctxCam.translate(w, 0); ctxCam.scale(-1, 1);
            }
            ctxCam.drawImage(results.image, 0, 0, w, h);
        }
        ctxCam.restore();

        // 2. Overlay
        ctxOverlay.clearRect(0, 0, w, h);
        if (!results.multiHandLandmarks || !results.multiHandLandmarks.length) {
            setStatus(s => ({ ...s, hand: false, drawing: false, interacting: false }));
            if (drawingActive) endStroke();
            lastPt = null; smoothPrev = null;
            setCursorPos({ x: -100, y: -100 });
            return;
        }

        setStatus(s => ({ ...s, hand: true }));
        const lm = results.multiHandLandmarks[0];
        const indexTip = lm[8];
        const thumbTip = lm[4];

        let rawX = mirror ? (1 - indexTip.x) * w : indexTip.x * w;
        let rawY = indexTip.y * h;
        let x = rawX, y = rawY;

        if (doSmooth) {
            if (!smoothPrev) smoothPrev = { x, y };
            else {
                const a = 0.25; x = smoothPrev.x + a * (x - smoothPrev.x); y = smoothPrev.y + a * (y - smoothPrev.y); smoothPrev = { x, y };
            }
        } else {
            smoothPrev = { x, y };
        }
        setCursorPos({ x, y });

        const distance = Math.sqrt(Math.pow(indexTip.x - thumbTip.x, 2) + Math.pow(indexTip.y - thumbTip.y, 2));
        const isPinching = distance < 0.05;

        // Interaction Check
        let isOverSidebar = false;
        if (sidebarOpen && sidebarRef.current && containerRef.current) {
            const rect = sidebarRef.current.getBoundingClientRect();
            const contRect = containerRef.current.getBoundingClientRect();
            const screenX = contRect.left + x;
            const screenY = contRect.top + y;
            if (screenX >= rect.left && screenX <= rect.right && screenY >= rect.top && screenY <= rect.bottom) {
                isOverSidebar = true;
            }
        }

        // Visualize
        if (isPinching) {
            ctxOverlay.beginPath(); ctxOverlay.arc(x, y, 10, 0, 2 * Math.PI);
            ctxOverlay.fillStyle = isOverSidebar ? 'rgba(56, 211, 159, 0.5)' : currColor; ctxOverlay.fill();
        }
        if (showLm && window.drawConnectors) window.drawConnectors(ctxOverlay, lm, window.HAND_CONNECTIONS, { color: '#6aa9ff', lineWidth: 2 });

        if (isOverSidebar) {
            if (drawingActive) endStroke();
            if (isPinching) {
                const now = Date.now();
                if (now - clickDebounceRef.current > 1000) {
                    if (containerRef.current) {
                        const contRect = containerRef.current.getBoundingClientRect();
                        triggerClick(contRect.left + x, contRect.top + y);
                        clickDebounceRef.current = now;
                    }
                }
                setStatus(s => ({ ...s, interacting: true, drawing: false }));
            } else {
                setStatus(s => ({ ...s, interacting: false, drawing: false }));
            }
        } else {
            setStatus(s => ({ ...s, interacting: false, drawing: isPinching }));
            if (isPinching) {
                const p = doPressure ? Math.max(0.1, 1 - distance * 10) : 1;
                if (!drawingActive) startStroke(x, y, p);
                else {
                    continueStroke(x, y, p);
                    if (['rect', 'circle', 'line'].includes(stateRef.current.tool)) {
                        redraw();
                    }
                }
            } else {
                if (drawingActive) endStroke();
            }
        }
    };

    const triggerClick = (x, y) => {
        const el = document.elementFromPoint(x, y);
        if (el) {
            let target = el;
            while (target && target !== document.body) {
                if (target.tagName === 'BUTTON' || target.getAttribute('role') === 'button' || target.onclick) {
                    target.click(); return true;
                }
                target = target.parentElement;
            }
        }
        return false;
    };


    // Unified Draw Logic
    const startStroke = (x, y, p) => {
        drawingActive = true;
        const { color: c, tool: t, baseThickness: b, canvasMode: cm } = stateRef.current;
        const mode = (t === 'eraser') ? 'eraser' : t; // 'pen', 'rect' etc
        const isChalk = cm === 'blackboard' && mode === 'pen';

        currentStrokeRef.current = {
            points: [{ x, y, w: p }],
            color: c,
            base: b,
            mode,
            isChalk
        };
        redoStackRef.current = [];
        lastPt = { x, y, w: p };
    };

    const continueStroke = (x, y, p) => {
        if (!currentStrokeRef.current) return;
        const point = { x, y, w: p };

        // For shapes, we replace the last point (end point) instead of appending
        if (['rect', 'circle', 'line'].includes(currentStrokeRef.current.mode)) {
            if (currentStrokeRef.current.points.length > 1) {
                currentStrokeRef.current.points.pop();
            }
            currentStrokeRef.current.points.push(point);
            return;
            // Note: renderStroke handles the visual logic for shapes using [0] and [last]
        }

        currentStrokeRef.current.points.push(point);

        // Instant Render for Pen/Eraser
        if (['pen', 'eraser'].includes(currentStrokeRef.current.mode)) {
            const ctx = contextRef.current.ctxDraw;
            const s = currentStrokeRef.current;
            ctx.save();
            // ... setup style ...
            if (s.mode === 'eraser') {
                ctx.globalCompositeOperation = 'destination-out';
                ctx.strokeStyle = 'rgba(0,0,0,1)';
            } else {
                ctx.globalCompositeOperation = 'source-over';
                ctx.strokeStyle = s.color;
                if (s.isChalk) { ctx.shadowBlur = 4; ctx.shadowColor = s.color; }
            }
            ctx.lineCap = 'round'; ctx.lineJoin = 'round';
            ctx.lineWidth = (s.base || 6) * p;

            if (lastPt) {
                ctx.beginPath();
                ctx.moveTo(lastPt.x, lastPt.y);
                ctx.lineTo(x, y);
                ctx.stroke();
            }
            ctx.restore();
            lastPt = point;
        }
    };

    const endStroke = () => {
        drawingActive = false;
        if (currentStrokeRef.current) {
            strokesRef.current.push(currentStrokeRef.current);
            redraw(); // To finalize shapes
        }
        currentStrokeRef.current = null;
        lastPt = null;
    };


    // UI Helpers
    const handleUndo = () => {
        if (strokesRef.current.length > 0) {
            redoStackRef.current.push(strokesRef.current.pop());
            redraw();
        }
    };
    const handleRedo = () => {
        if (redoStackRef.current.length > 0) {
            strokesRef.current.push(redoStackRef.current.pop());
            redraw();
        }
    };
    const handleClear = () => {
        strokesRef.current = [];
        redoStackRef.current = [];
        redraw();
    };

    // Exports
    const exportImage = () => {
        const can1 = camCanvasRef.current;
        const can2 = drawCanvasRef.current;
        if (!can1 || !can2) return;
        const temp = document.createElement('canvas');
        temp.width = can1.width; temp.height = can1.height;
        const ctx = temp.getContext('2d');
        ctx.drawImage(can1, 0, 0); ctx.drawImage(can2, 0, 0);

        const link = document.createElement('a');
        link.download = `AirSketch_${Date.now()}.png`;
        link.href = temp.toDataURL('image/png');
        link.click();
    };

    const toggleRecording = () => {
        if (recording) {
            setRecording(false);
            if (mediaRecorderRef.current) mediaRecorderRef.current.stop();
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
            return;
        }

        const can1 = camCanvasRef.current;
        const can2 = drawCanvasRef.current;
        if (!can1 || !can2) return;

        const tempCan = document.createElement('canvas');
        tempCan.width = can1.width; tempCan.height = can1.height;
        const ctx = tempCan.getContext('2d');

        const drawLoop = () => {
            ctx.clearRect(0, 0, tempCan.width, tempCan.height);
            ctx.drawImage(can1, 0, 0);
            ctx.drawImage(can2, 0, 0);
            rafRef.current = requestAnimationFrame(drawLoop);
        };
        drawLoop();

        const stream = tempCan.captureStream(30);
        const mr = new MediaRecorder(stream, { mimeType: 'video/webm' });
        mr.ondataavailable = e => { if (e.data.size > 0) recordedChunksRef.current.push(e.data); };
        mr.onstop = () => {
            const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a'); a.href = url; a.download = `AirSketch_Vid_${Date.now()}.webm`; a.click();
            recordedChunksRef.current = [];
        };
        mr.start();
        mediaRecorderRef.current = mr;
        setRecording(true);
    };

    return (
        <Box sx={{ height: 'calc(100vh - 80px)', display: 'flex', overflow: 'hidden', position: 'relative', bgcolor: '#090c12' }}>
            {/* Main Stage */}
            <Box
                ref={containerRef}
                sx={{
                    flexGrow: 1, position: 'relative', bgcolor: '#000',
                    cursor: inputMode === 'mouse' ? 'crosshair' : 'none',
                    touchAction: 'none'
                }}
                onMouseDown={handlePointerDown}
                onMouseMove={handlePointerMove}
                onMouseUp={handlePointerUp}
            >
                {!window.isSecureContext && (
                    <Box sx={{ position: 'absolute', top: 20, left: 20, zIndex: 50, maxWidth: 400 }}>
                        <Alert severity="warning">
                            Camera access requires a Secure Context (HTTPS or localhost). To use this feature securely on your local network, please configure your build to serve via HTTPS.
                        </Alert>
                    </Box>
                )}

                {loading && <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'white', flexDirection: 'column', gap: 2 }}>
                    <CircularProgress color="primary" size={60} />
                    <Typography>Initializing...</Typography>
                </Box>}

                <video ref={videoRef} style={{ display: 'none' }} playsInline muted></video>
                <canvas ref={camCanvasRef} style={{ position: 'absolute', inset: 0 }} />
                <canvas ref={drawCanvasRef} style={{ position: 'absolute', inset: 0 }} />
                <canvas ref={overlayRef} style={{ position: 'absolute', inset: 0 }} />

                {/* Text Input Overlay */}
                {textInput && (
                    <TextField
                        autoFocus
                        variant="standard"
                        value={textInput.text}
                        onChange={(e) => setTextInput({ ...textInput, text: e.target.value })}
                        onKeyDown={(e) => { if (e.key === 'Enter') commitText(); }}
                        onBlur={commitText}
                        sx={{
                            position: 'absolute',
                            left: textInput.x,
                            top: textInput.y,
                            transform: 'translate(0, -50%)',
                            input: {
                                color: textInput.color,
                                fontSize: `${textInput.size * 4}px`,
                                fontWeight: 'bold',
                                fontFamily: 'Inter',
                                textShadow: '0 2px 4px rgba(0,0,0,0.5)',
                                borderBottom: '2px solid white'
                            }
                        }}
                    />
                )}

                {/* Hand Cursor */}
                {inputMode === 'hands' && (
                    <Box sx={{
                        position: 'absolute', left: cursorPos.x, top: cursorPos.y, transform: 'translate(-50%, -50%)',
                        pointerEvents: 'none', display: cursorPos.x < 0 ? 'none' : 'flex',
                        width: status.drawing ? thickness : 20, height: status.drawing ? thickness : 20,
                        borderRadius: '50%', bgcolor: status.drawing ? color : 'transparent',
                        border: `2px solid ${status.interacting ? '#38d39f' : color}`,
                        boxShadow: `0 0 10px ${status.interacting ? '#38d39f' : color}`,
                        transition: 'width 0.1s, height 0.1s, background-color 0.1s'
                    }} />
                )}

                {/* Sidebar Toggle */}
                {!sidebarOpen && <IconButton onClick={() => setSidebarOpen(true)} sx={{ position: 'absolute', top: 20, right: 20, bgcolor: 'rgba(0,0,0,0.6)', color: 'white' }}>
                    <MenuIcon />
                </IconButton>}
            </Box>

            {/* Sidebar */}
            {sidebarOpen && <Paper
                ref={sidebarRef}
                elevation={10}
                sx={{
                    width: 340,
                    bgcolor: (theme) => theme.palette.mode === 'dark' ? '#0e1420' : theme.palette.background.paper,
                    borderLeft: (theme) => `1px solid ${theme.palette.divider}`,
                    p: 2,
                    display: 'flex', flexDirection: 'column', gap: 2, overflowY: 'auto',
                    color: (theme) => theme.palette.text.primary, zIndex: 10
                }}
            >
                <Box sx={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
                    <IconButton size="small" onClick={() => setSidebarOpen(false)}>
                        <CloseIcon />
                    </IconButton>
                </Box>

                {/* Input Mode */}
                <Box sx={{ bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)', p: 1, borderRadius: 2, display: 'flex', justifyContent: 'space-between' }}>
                    <ToggleButtonGroup
                        value={inputMode}
                        exclusive
                        onChange={(e, v) => v && setInputMode(v)}
                        size="small"
                        sx={{ width: '100%', '& .MuiToggleButton-root': { color: '#97a1b3', border: 'none', width: '50%' }, '& .Mui-selected': { bgcolor: '#8b7dff !important', color: 'white !important' } }}
                    >
                        <ToggleButton value="hands"><HandIcon sx={{ mr: 1 }} /> Gesture</ToggleButton>
                        <ToggleButton value="mouse"><MouseIcon sx={{ mr: 1 }} /> Mouse</ToggleButton>
                    </ToggleButtonGroup>
                </Box>

                {/* Canvas Mode */}
                <Section title="Canvas">
                    <Stack direction="row" spacing={1}>
                        <ToolButton active={canvasMode === 'camera'} onClick={() => { setCanvasMode('camera'); setColor('#8b7dff'); }} icon={<CameraIcon />} label="Cam" />
                        <ToolButton active={canvasMode === 'blackboard'} onClick={() => { setCanvasMode('blackboard'); setColor('#ffffff'); }} icon={<BlackboardIcon />} label="Board" />
                        <ToolButton active={canvasMode === 'whiteboard'} onClick={() => { setCanvasMode('whiteboard'); setColor('#1e293b'); }} icon={<WhiteboardIcon />} label="White" />
                    </Stack>
                </Section>

                {/* Tools */}
                <Section title="Tools">
                    <Grid container spacing={1}>
                        <Grid item xs={4}><ToolButton active={tool === 'pen'} onClick={() => setTool('pen')} icon={<BrushIcon />} label="Pen" /></Grid>
                        <Grid item xs={4}><ToolButton active={tool === 'eraser'} onClick={() => setTool('eraser')} icon={<DeleteIcon />} label="Eraser" /></Grid>
                        <Grid item xs={4}><ToolButton active={tool === 'text'} onClick={() => setTool('text')} icon={<TextIcon />} label="Text" /></Grid>
                        <Grid item xs={4}><ToolButton active={tool === 'rect'} onClick={() => setTool('rect')} icon={<RectIcon />} label="Rect" /></Grid>
                        <Grid item xs={4}><ToolButton active={tool === 'circle'} onClick={() => setTool('circle')} icon={<CircleIcon />} label="Circle" /></Grid>
                        <Grid item xs={4}><ToolButton active={tool === 'line'} onClick={() => setTool('line')} icon={<LineIcon />} label="Line" /></Grid>
                    </Grid>
                </Section>

                <Section title={`Size: ${thickness}px`}>
                    <Slider value={thickness} onChange={(e, v) => setThickness(v)} min={1} max={40} sx={{ color: color }} />
                </Section>

                {/* Colors */}
                <Section title="Colors">
                    <Grid container spacing={1}>
                        {["#8b7dff", "#5bd4bf", "#ffd166", "#ff6b7a", "#64b5f6", "#ffffff", "#000000", "#1e272e"].map(c => (
                            <Grid item key={c}>
                                <Box
                                    onClick={() => setColor(c)}
                                    sx={{
                                        width: 28, height: 28, borderRadius: '50%', bgcolor: c, cursor: 'pointer',
                                        border: color === c ? '2px solid white' : '1px solid rgba(255,255,255,0.2)',
                                        boxShadow: color === c ? `0 0 10px ${c}` : 'none'
                                    }}
                                />
                            </Grid>
                        ))}
                    </Grid>
                </Section>

                {/* Actions */}
                <Stack direction="row" spacing={1} mt="auto">
                    <Button fullWidth variant="outlined" onClick={handleUndo} sx={{ color: 'text.primary', borderColor: 'divider' }}><UndoIcon /></Button>
                    <Button fullWidth variant="outlined" onClick={handleRedo} sx={{ color: 'text.primary', borderColor: 'divider' }}><RedoIcon /></Button>
                    <Button fullWidth variant="outlined" style={{ borderColor: 'rgba(255,107,122,0.5)' }} sx={{ color: 'error.main' }} onClick={handleClear}><DeleteIcon /></Button>
                </Stack>

                <Section title="Export">
                    <Stack direction="row" spacing={1}>
                        <Button fullWidth variant="contained" onClick={exportImage} startIcon={<DownloadIcon />} sx={{ bgcolor: 'secondary.main', color: 'white', fontWeight: 'bold' }}>Image</Button>
                        <Button fullWidth variant="contained" onClick={toggleRecording} startIcon={recording ? <StopIcon /> : <RecordIcon />} sx={{ bgcolor: recording ? 'error.main' : 'primary.main', color: 'white', fontWeight: 'bold' }}>{recording ? 'Stop' : 'Video'}</Button>
                    </Stack>
                </Section>
            </Paper>}
        </Box>
    );
};

// Simplified Subcomponents
const Section = ({ title, children }) => (
    <Box sx={{ bgcolor: 'rgba(255,255,255,0.03)', p: 1.5, borderRadius: 2 }}>
        <Typography variant="caption" sx={{ color: '#97a1b3', mb: 1, display: 'block', fontWeight: 700, textTransform: 'uppercase' }}>{title}</Typography>
        {children}
    </Box>
);

const ToolButton = ({ active, onClick, icon, label }) => (
    <Button
        fullWidth
        onClick={onClick}
        startIcon={icon}
        size="small"
        sx={{
            bgcolor: active ? 'rgba(139, 125, 255, 0.2)' : 'transparent',
            color: active ? '#8b7dff' : '#97a1b3',
            border: active ? '1px solid #8b7dff' : '1px solid rgba(255,255,255,0.1)',
            justifyContent: 'flex-start',
            textTransform: 'none',
            minWidth: 0,
            px: 1
        }}
    >
        {label}
    </Button>
);

export default AirSketch;
