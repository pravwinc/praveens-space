import React, { useState, useRef, useEffect } from 'react';
import {
    Box, Typography, Button, Paper, Stack, IconButton, Slider, Tooltip,
    ToggleButton, ToggleButtonGroup, Alert
} from '@mui/material';
import {
    ScreenshotMonitor as ScreenshotIcon,
    Save as SaveIcon,
    Delete as DeleteIcon,
    Brush as BrushIcon,
    TextFields as TextIcon,
    Crop as CropIcon,
    Undo as UndoIcon,
    Redo as RedoIcon,
    ArrowForward as ArrowIcon,
    RectangleOutlined as RectIcon,
    CircleOutlined as CircleIcon,
    Check as CheckIcon
} from '@mui/icons-material';

const ScreenshotEditor = () => {
    const [image, setImage] = useState(null);
    const canvasRef = useRef(null);
    const [tool, setTool] = useState('brush'); // brush, arrow, rect, text
    const [color, setColor] = useState('#ff0000');
    const [lineWidth, setLineWidth] = useState(4);
    const [saved, setSaved] = useState(false);

    // History
    const historyRef = useRef([]);
    const [historyStep, setHistoryStep] = useState(-1);

    const captureScreen = async () => {
        try {
            const stream = await navigator.mediaDevices.getDisplayMedia({ video: { cursor: 'always' }, audio: false });
            const track = stream.getVideoTracks()[0];
            const imageCapture = new ImageCapture(track);
            const bitmap = await imageCapture.grabFrame();

            // Generate canvas
            const canvas = document.createElement('canvas');
            canvas.width = bitmap.width;
            canvas.height = bitmap.height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(bitmap, 0, 0);

            // Stop stream
            track.stop();

            setImage(canvas.toDataURL());

            // Init main canvas
            setTimeout(() => {
                initCanvas(canvas);
            }, 100);

        } catch (err) {
            console.error("Error capturing screen:", err);
            // Fallback for simple grabs if grabbed frame fails or is not supported
        }
    };

    const initCanvas = (sourceCanvas) => {
        const c = canvasRef.current;
        if (!c) return;
        c.width = sourceCanvas.width;
        c.height = sourceCanvas.height;
        // Scale down via CSS if too big, but keep resolution
        const ctx = c.getContext('2d');
        ctx.drawImage(sourceCanvas, 0, 0);
        saveHistory();
    };

    const saveHistory = () => {
        const c = canvasRef.current;
        if (c) {
            const data = c.toDataURL();
            const newHistory = historyRef.current.slice(0, historyStep + 1);
            newHistory.push(data);
            historyRef.current = newHistory;
            setHistoryStep(newHistory.length - 1);
        }
    };

    const handleUndo = () => {
        if (historyStep > 0) {
            const prev = historyRef.current[historyStep - 1];
            loadImage(prev, historyStep - 1);
        }
    };

    const handleRedo = () => {
        if (historyStep < historyRef.current.length - 1) {
            const next = historyRef.current[historyStep + 1];
            loadImage(next, historyStep + 1);
        }
    };

    const loadImage = (src, step) => {
        const img = new Image();
        img.src = src;
        img.onload = () => {
            const c = canvasRef.current;
            const ctx = c.getContext('2d');
            ctx.clearRect(0, 0, c.width, c.height);
            ctx.drawImage(img, 0, 0);
            setHistoryStep(step);
        };
    };

    const handleSave = () => {
        const link = document.createElement('a');
        link.download = `screenshot_${Date.now()}.png`;
        link.href = canvasRef.current.toDataURL();
        link.click();
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
    };

    // Painting Logic
    const isDrawing = useRef(false);
    const startPos = useRef({ x: 0, y: 0 });
    const snapshot = useRef(null);

    const getPos = (e) => {
        const rect = canvasRef.current.getBoundingClientRect();
        const scaleX = canvasRef.current.width / rect.width;
        const scaleY = canvasRef.current.height / rect.height;
        return {
            x: (e.clientX - rect.left) * scaleX,
            y: (e.clientY - rect.top) * scaleY
        };
    };

    const startDraw = (e) => {
        isDrawing.current = true;
        const pos = getPos(e);
        startPos.current = pos;

        const ctx = canvasRef.current.getContext('2d');
        snapshot.current = ctx.getImageData(0, 0, canvasRef.current.width, canvasRef.current.height);

        ctx.beginPath();
        ctx.moveTo(pos.x, pos.y);
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
    };

    const draw = (e) => {
        if (!isDrawing.current) return;
        const pos = getPos(e);
        const ctx = canvasRef.current.getContext('2d');

        if (tool === 'brush') {
            ctx.lineTo(pos.x, pos.y);
            ctx.stroke();
        } else if (['arrow', 'rect'].includes(tool)) {
            // Restore snapshot to avoid trails
            ctx.putImageData(snapshot.current, 0, 0);
            ctx.beginPath();

            if (tool === 'rect') {
                ctx.rect(startPos.current.x, startPos.current.y, pos.x - startPos.current.x, pos.y - startPos.current.y);
                ctx.stroke();
            } else if (tool === 'arrow') {
                // Draw line
                ctx.moveTo(startPos.current.x, startPos.current.y);
                ctx.lineTo(pos.x, pos.y);
                ctx.stroke();

                // Draw arrowhead (simple)
                const angle = Math.atan2(pos.y - startPos.current.y, pos.x - startPos.current.x);
                ctx.beginPath();
                ctx.moveTo(pos.x, pos.y);
                ctx.lineTo(pos.x - 15 * Math.cos(angle - Math.PI / 6), pos.y - 15 * Math.sin(angle - Math.PI / 6));
                ctx.moveTo(pos.x, pos.y);
                ctx.lineTo(pos.x - 15 * Math.cos(angle + Math.PI / 6), pos.y - 15 * Math.sin(angle + Math.PI / 6));
                ctx.stroke();
            }
        }
    };

    const stopDraw = () => {
        if (isDrawing.current) {
            isDrawing.current = false;
            saveHistory();
        }
    };

    // Add text on click if tool is text
    const handleCanvasClick = (e) => {
        if (tool === 'text') {
            const text = prompt("Enter text:", "");
            if (text) {
                const pos = getPos(e);
                const ctx = canvasRef.current.getContext('2d');
                ctx.font = `${lineWidth * 5}px Arial`;
                ctx.fillStyle = color;
                ctx.fillText(text, pos.x, pos.y);
                saveHistory();
            }
        }
    };

    return (
        <Box sx={{ maxWidth: 1400, mx: 'auto', p: 4, height: 'calc(100vh - 100px)', display: 'flex', flexDirection: 'column' }}>
            {/* Header / Toolbar */}
            <Box sx={{ mb: 2, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
                <Box>
                    {/* Header Removed */}
                    <Typography variant="caption" color="text.secondary">Capture screen and annotate.</Typography>
                </Box>
                <Stack direction="row" spacing={2}>
                    <Button variant="contained" startIcon={<ScreenshotIcon />} onClick={captureScreen} color="primary">
                        New Snip
                    </Button>
                    <Button variant="outlined" startIcon={saved ? <CheckIcon /> : <SaveIcon />} onClick={handleSave} disabled={!image}>
                        {saved ? "Saved" : "Save to Desktop"}
                    </Button>
                </Stack>
            </Box>

            {/* Secure Context Banner */}
            {!window.isSecureContext && (
                <Alert severity="warning" sx={{ mb: 2 }}>
                    Screen capture requires a Secure Context (HTTPS or localhost).
                    To use this feature securely on your local network, please configure your build to serve via HTTPS or use a tunneling service.
                </Alert>
            )}

            {image ? (
                <Box sx={{ flexGrow: 1, display: 'flex', gap: 2, overflow: 'hidden' }}>
                    {/* Toolbar */}
                    <Paper sx={{ p: 2, width: 60, display: 'flex', flexDirection: 'column', gap: 2, alignItems: 'center' }}>
                        <Stack spacing={1}>
                            <Tooltip title="Brush"><IconButton onClick={() => setTool('brush')} color={tool === 'brush' ? 'primary' : 'default'}><BrushIcon /></IconButton></Tooltip>
                            <Tooltip title="Arrow"><IconButton onClick={() => setTool('arrow')} color={tool === 'arrow' ? 'primary' : 'default'}><ArrowIcon /></IconButton></Tooltip>
                            <Tooltip title="Rectangle"><IconButton onClick={() => setTool('rect')} color={tool === 'rect' ? 'primary' : 'default'}><RectIcon /></IconButton></Tooltip>
                            <Tooltip title="Text"><IconButton onClick={() => setTool('text')} color={tool === 'text' ? 'primary' : 'default'}><TextIcon /></IconButton></Tooltip>
                        </Stack>
                        <Box sx={{ width: '100%', height: 1, bgcolor: 'divider', my: 1 }} />
                        <Stack spacing={1}>
                            {['#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ffffff', '#000000'].map(c => (
                                <Box
                                    key={c}
                                    onClick={() => setColor(c)}
                                    sx={{ width: 24, height: 24, borderRadius: '50%', bgcolor: c, cursor: 'pointer', border: color === c ? '2px solid gray' : '1px solid #ddd' }}
                                />
                            ))}
                        </Stack>
                        <Box sx={{ width: '100%', height: 1, bgcolor: 'divider', my: 1 }} />
                        <Slider orientation="vertical" value={lineWidth} min={1} max={20} onChange={(e, v) => setLineWidth(v)} sx={{ height: 100 }} />

                        <Box sx={{ mt: 'auto' }}>
                            <IconButton onClick={handleUndo} disabled={historyStep <= 0}><UndoIcon /></IconButton>
                            <IconButton onClick={handleRedo} disabled={historyStep >= historyRef.current.length - 1}><RedoIcon /></IconButton>
                        </Box>
                    </Paper>

                    {/* Canvas Area */}
                    <Box sx={{ flexGrow: 1, overflow: 'auto', bgcolor: '#333', display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2, borderRadius: 2 }}>
                        <canvas
                            ref={canvasRef}
                            onMouseDown={startDraw}
                            onMouseMove={draw}
                            onMouseUp={stopDraw}
                            onMouseLeave={stopDraw}
                            onClick={handleCanvasClick}
                            style={{ maxWidth: '100%', maxHeight: '100%', boxShadow: '0 0 20px rgba(0,0,0,0.5)', cursor: 'crosshair' }}
                        />
                    </Box>
                </Box>
            ) : (
                <Paper sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', border: '2px dashed', borderColor: 'divider', bgcolor: 'transparent' }}>
                    <ScreenshotIcon sx={{ fontSize: 80, color: 'text.secondary', mb: 2, opacity: 0.5 }} />
                    <Typography color="text.secondary">Click "New Snip" to capture your screen.</Typography>
                </Paper>
            )}
        </Box>
    );
};

export default ScreenshotEditor;
