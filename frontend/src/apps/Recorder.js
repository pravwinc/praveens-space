import React, { useState, useRef, useEffect } from 'react';
import {
    Box, Typography, Button, Paper, Grid, Stack, IconButton, Alert,
    ToggleButton, ToggleButtonGroup, Card, CardMedia, CardActions,
    LinearProgress
} from '@mui/material';
import {
    Mic as MicIcon,
    Videocam as VideoIcon,
    ScreenShare as ScreenIcon,
    RadioButtonChecked as RecordIcon,
    Stop as StopIcon,
    Download as DownloadIcon,
    Delete as DeleteIcon,
    Camera as CameraIcon,
    VolumeOff as VolumeOffIcon,
    VolumeUp as VolumeUpIcon
} from '@mui/icons-material';

const Recorder = () => {
    const [mode, setMode] = useState('video'); // audio, video, screen
    const [recording, setRecording] = useState(false);
    const [mediaBlobUrl, setMediaBlobUrl] = useState(null);
    const [stream, setStream] = useState(null);
    const [error, setError] = useState('');
    const [withAudio, setWithAudio] = useState(true);
    const [capturedPhoto, setCapturedPhoto] = useState(null);

    const videoPreviewRef = useRef(null);
    const mediaRecorderRef = useRef(null);
    const chunksRef = useRef([]);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            stopStream();
        };
    }, []);

    const stopStream = () => {
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
        }
        setStream(null);
        if (videoPreviewRef.current) {
            videoPreviewRef.current.srcObject = null;
        }
    };

    const startStream = async () => {
        stopStream();
        setError('');
        setMediaBlobUrl(null);
        setCapturedPhoto(null);

        try {
            let newStream;
            const audioConstraints = withAudio ? { echoCancellation: true, noiseSuppression: true } : false;

            if (mode === 'audio') {
                newStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
            } else if (mode === 'video') {
                newStream = await navigator.mediaDevices.getUserMedia({
                    video: { width: 1280, height: 720 },
                    audio: audioConstraints
                });
            } else if (mode === 'screen') {
                newStream = await navigator.mediaDevices.getDisplayMedia({
                    video: true,
                    audio: audioConstraints // System audio
                });

                // If user wants microphone mixed in with screen, that's more complex (requires Web Audio API mixing).
                // For now, getDisplayMedia audio captures system audio. 
                // To keep it simple and low RAM, we rely on standard APIs.
            }

            setStream(newStream);
            // Preview handled by useEffect
        } catch (err) {
            console.error(err);
            setError(`Failed to access media: ${err.message}`);
        }
    };

    useEffect(() => {
        if (videoPreviewRef.current && stream && mode !== 'audio') {
            videoPreviewRef.current.srcObject = stream;
        }
    }, [stream, mode]);

    const handleStartRecording = () => {
        if (!stream) {
            startStream().then(() => {
                // Wait a bit for stream? No, startStream is async.
                // Actually startStream updates state, so we might need to wait for state or just use the local stream var if we refactored.
                // Better UX: User sees preview, then clicks record.
                setError("Please start the preview first (or grant permissions).");
            });
            return;
        }

        chunksRef.current = [];
        const mimeType = mode === 'audio' ? 'audio/webm' : 'video/webm;codecs=vp9';

        try {
            const recorder = new MediaRecorder(stream, { mimeType });

            recorder.ondataavailable = (e) => {
                if (e.data.size > 0) chunksRef.current.push(e.data);
            };

            recorder.onstop = () => {
                const blob = new Blob(chunksRef.current, { type: mimeType });
                const url = URL.createObjectURL(blob);
                setMediaBlobUrl(url);
                setRecording(false);
                // Don't stop stream automatically so user can record again? 
                // Or stop it to save resources. Let's stop it.
                stopStream();
            };

            recorder.start();
            setRecording(true);
            mediaRecorderRef.current = recorder;
        } catch (e) {
            setError(`Recorder Error: ${e.message}. Try a different mode or browser.`);
        }
    };

    const handleStopRecording = () => {
        if (mediaRecorderRef.current && recording) {
            mediaRecorderRef.current.stop();
        }
    };

    const handleTakePhoto = () => {
        if (!stream || mode === 'audio') return;

        const track = stream.getVideoTracks()[0];
        const imageCapture = new ImageCapture(track);

        imageCapture.takePhoto()
            .then(blob => {
                setCapturedPhoto(URL.createObjectURL(blob));
                stopStream();
            })
            .catch(error => setError('Error taking photo: ' + error));
    };

    const downloadMedia = (url, ext) => {
        const a = document.createElement('a');
        a.href = url;
        a.download = `recording_${new Date().toISOString()}.${ext}`;
        a.click();
    };

    return (
        <Box sx={{ maxWidth: 1000, mx: 'auto', p: 4 }}>
            {/* Header Removed */}
            <Typography variant="body2" color="text.secondary" mb={4}>
                Capture audio, video, or screen content locally. No data leaves your device.
            </Typography>

            {/* Secure Context Banner */}
            {!window.isSecureContext && (
                <Alert severity="warning" sx={{ mb: 4 }}>
                    Media capture requires a Secure Context (HTTPS or localhost).
                    To use this feature securely on your local network, please configure your build to serve via HTTPS or use a tunneling service.
                </Alert>
            )}

            <Grid container spacing={4}>
                {/* Controls */}
                <Grid item xs={12} md={4}>
                    <Paper elevation={0} sx={{ p: 3, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
                        <Stack spacing={3}>
                            <ToggleButtonGroup
                                value={mode}
                                exclusive
                                onChange={(e, v) => v && setMode(v)}
                                fullWidth
                                color="primary"
                            >
                                <ToggleButton value="audio"><MicIcon sx={{ mr: 1 }} /> Audio</ToggleButton>
                                <ToggleButton value="video"><VideoIcon sx={{ mr: 1 }} /> Video</ToggleButton>
                                <ToggleButton value="screen"><ScreenIcon sx={{ mr: 1 }} /> Screen</ToggleButton>
                            </ToggleButtonGroup>

                            {mode !== 'audio' && (
                                <Button
                                    variant={withAudio ? "contained" : "outlined"}
                                    color={withAudio ? "primary" : "inherit"}
                                    onClick={() => setWithAudio(!withAudio)}
                                    startIcon={withAudio ? <VolumeUpIcon /> : <VolumeOffIcon />}
                                >
                                    {withAudio ? "Audio Enabled" : "Audio Muted"}
                                </Button>
                            )}

                            {!stream && !mediaBlobUrl && !capturedPhoto && (
                                <Button variant="contained" size="large" onClick={startStream}>
                                    Initialize {mode}
                                </Button>
                            )}

                            {error && <Alert severity="error">{error}</Alert>}

                            {stream && (
                                <Stack spacing={2}>
                                    {!recording ? (
                                        <React.Fragment>
                                            <Button
                                                variant="contained"
                                                color="error"
                                                size="large"
                                                startIcon={<RecordIcon />}
                                                onClick={handleStartRecording}
                                            >
                                                Start Recording
                                            </Button>
                                            {mode !== 'audio' && (
                                                <Button
                                                    variant="outlined"
                                                    startIcon={<CameraIcon />}
                                                    onClick={handleTakePhoto}
                                                >
                                                    Take Photo
                                                </Button>
                                            )}
                                        </React.Fragment>
                                    ) : (
                                        <Box sx={{ textAlign: 'center', py: 2, bgcolor: 'error.dark', borderRadius: 2, color: 'white', animation: 'pulse 1.5s infinite' }}>
                                            <Typography variant="h6" fontWeight="bold">RECORDING</Typography>
                                            <Button sx={{ mt: 1, color: 'white', borderColor: 'white' }} variant="outlined" onClick={handleStopRecording} startIcon={<StopIcon />}>Stop</Button>
                                            <style>{`@keyframes pulse { 0% { opacity: 1; } 50% { opacity: 0.7; } 100% { opacity: 1; } }`}</style>
                                        </Box>
                                    )}
                                    <Button color="inherit" onClick={() => { stopStream(); setStream(null); }}>Cancel / Reset</Button>
                                </Stack>
                            )}
                        </Stack>
                    </Paper>
                </Grid>

                {/* Preview / Result */}
                <Grid item xs={12} md={8}>
                    <Paper elevation={0} sx={{
                        p: 0, overflow: 'hidden', borderRadius: 3,
                        bgcolor: 'black', width: '100%', height: 400,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        border: '1px solid', borderColor: 'divider'
                    }}>
                        {!stream && !mediaBlobUrl && !capturedPhoto && (
                            <Typography color="rgba(255,255,255,0.3)">Preview will appear here</Typography>
                        )}

                        {/* Live Preview */}
                        {stream && mode !== 'audio' && (
                            <video
                                ref={videoPreviewRef}
                                autoPlay
                                muted
                                playsInline
                                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                            />
                        )}

                        {/* Audio Visualizer Placeholder */}
                        {stream && mode === 'audio' && (
                            <Box sx={{ width: '80%', textAlign: 'center' }}>
                                <MicIcon sx={{ fontSize: 80, color: 'primary.main', mb: 2 }} />
                                <LinearProgress color="primary" sx={{ height: 10, borderRadius: 5 }} />
                                <Typography sx={{ color: 'white', mt: 2 }}>Microphone Active</Typography>
                            </Box>
                        )}

                        {/* Result: Video */}
                        {mediaBlobUrl && mode !== 'audio' && (
                            <video src={mediaBlobUrl} controls style={{ width: '100%', height: '100%' }} />
                        )}

                        {/* Result: Audio */}
                        {mediaBlobUrl && mode === 'audio' && (
                            <audio src={mediaBlobUrl} controls style={{ width: '80%' }} />
                        )}

                        {/* Result: Photo */}
                        {capturedPhoto && (
                            <img src={capturedPhoto} alt="Captured" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                        )}
                    </Paper>

                    {(mediaBlobUrl || capturedPhoto) && (
                        <Stack direction="row" spacing={2} justifyContent="flex-end" sx={{ mt: 2 }}>
                            <Button
                                variant="outlined"
                                color="error"
                                startIcon={<DeleteIcon />}
                                onClick={() => { setMediaBlobUrl(null); setCapturedPhoto(null); }}
                            >
                                Discard
                            </Button>
                            <Button
                                variant="contained"
                                color="success"
                                startIcon={<DownloadIcon />}
                                onClick={() => {
                                    if (mediaBlobUrl) downloadMedia(mediaBlobUrl, mode === 'audio' ? 'webm' : 'webm');
                                    if (capturedPhoto) downloadMedia(capturedPhoto, 'png');
                                }}
                            >
                                Download
                            </Button>
                        </Stack>
                    )}
                </Grid>
            </Grid>
        </Box>
    );
};

export default Recorder;
