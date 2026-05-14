import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Grid, Paper, IconButton, TextField, Button,
  Divider, Card, CardContent, CircularProgress, Alert, Tooltip, Stack
} from '@mui/material';
import PowerSettingsNewIcon from '@mui/icons-material/PowerSettingsNew';
import VolumeUpIcon from '@mui/icons-material/VolumeUp';
import VolumeDownIcon from '@mui/icons-material/VolumeDown';
import VolumeOffIcon from '@mui/icons-material/VolumeOff';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import KeyboardArrowLeftIcon from '@mui/icons-material/KeyboardArrowLeft';
import KeyboardArrowRightIcon from '@mui/icons-material/KeyboardArrowRight';
import RadioButtonCheckedIcon from '@mui/icons-material/RadioButtonChecked';
import KeyboardReturnIcon from '@mui/icons-material/KeyboardReturn';
import FastRewindIcon from '@mui/icons-material/FastRewind';
import FastForwardIcon from '@mui/icons-material/FastForward';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import PauseIcon from '@mui/icons-material/Pause';
import LiveTvIcon from '@mui/icons-material/LiveTv';
import StopIcon from '@mui/icons-material/Stop';

const TvRemote = () => {
    const [tvIp, setTvIp] = useState(localStorage.getItem('tvRemoteIp') || '');
    const [statusMessage, setStatusMessage] = useState({ text: '', type: 'info' });
    const [isChecking, setIsChecking] = useState(false);

    useEffect(() => {
        if (tvIp) {
            localStorage.setItem('tvRemoteIp', tvIp);
        }
    }, [tvIp]);

    const showMsg = (text, type = 'info') => {
        setStatusMessage({ text, type });
        setTimeout(() => setStatusMessage({ text: '', type: 'info' }), 4000);
    };

    const handleCheckConnection = async () => {
        if (!tvIp) return showMsg("Please enter a TV IP address first", "error");
        setIsChecking(true);
        setStatusMessage({ text: "Checking connection... Ensure TV is ON and permission is granted.", type: "info" });
        try {
            const res = await fetch(`/api/remote/status?tv_ip=${encodeURIComponent(tvIp)}`);
            const data = await res.json();
            if (data.status === "success") {
                showMsg(`Connected successfully!`, "success");
            } else {
                showMsg(`Failed to connect: ${data.detail || 'Unknown error'}`, "error");
            }
        } catch (e) {
            showMsg("Network error contacting the server app", "error");
        }
        setIsChecking(false);
    };

    const sendKey = async (keyCode) => {
        if (!tvIp) return showMsg("Configure TV IP address first", "warning");

        try {
            const res = await fetch('/api/remote/control', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ tv_ip: tvIp, key_code: keyCode })
            });
            const data = await res.json();
            if (!res.ok) {
                showMsg(data.detail || "Error sending command", "error");
            }
        } catch (e) {
            showMsg("Network error contacting the server app", "error");
        }
    };

    const ControlButton = ({ icon, code, label, color = "inherit", sx = {}, ...props }) => (
        <Tooltip title={label}>
            <IconButton 
                onClick={() => sendKey(code)} 
                color={color}
                sx={{ 
                    bgcolor: 'action.hover', 
                    width: 60, height: 60, 
                    boxShadow: '0px 4px 10px rgba(0,0,0,0.1)',
                    ...sx 
                }}
                {...props}
            >
                {icon}
            </IconButton>
        </Tooltip>
    );

    return (
        <Box sx={{ maxWidth: 800, mx: 'auto', mt: 4 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 3, gap: 2 }}>
                <LiveTvIcon color="primary" sx={{ fontSize: 40 }} />
                <Box>
                    <Typography variant="h4" fontWeight="700">Global TV Remote</Typography>
                    <Typography variant="body2" color="text.secondary">Control your Samsung/Smart TV over Wi-Fi</Typography>
                </Box>
            </Box>

            <Grid container spacing={4}>
                {/* Configuration / Status */}
                <Grid item xs={12} md={5}>
                    <Paper elevation={3} sx={{ p: 3, borderRadius: 4, mb: 3 }}>
                        <Typography variant="h6" gutterBottom>Network Configuration</Typography>
                        <Divider sx={{ mb: 2 }} />
                        
                        <Typography variant="body2" color="text.secondary" paragraph>
                            Enter the local IP address of your Smart TV. The TV must be on the same local network as the application server. (e.g. 192.168.1.100)
                        </Typography>

                        <TextField
                            fullWidth
                            label="TV IP Address"
                            variant="outlined"
                            value={tvIp}
                            onChange={(e) => setTvIp(e.target.value)}
                            sx={{ mb: 2 }}
                        />
                        
                        <Button 
                            variant="contained" 
                            fullWidth 
                            onClick={handleCheckConnection}
                            disabled={isChecking || !tvIp}
                            startIcon={isChecking ? <CircularProgress size={20} color="inherit" /> : <LiveTvIcon />}
                        >
                            {isChecking ? "Checking..." : "Test Connection"}
                        </Button>
                    </Paper>

                    {statusMessage.text && (
                        <Alert severity={statusMessage.type} sx={{ borderRadius: 2 }}>
                            {statusMessage.text}
                        </Alert>
                    )}
                    
                    <Paper elevation={0} sx={{ p: 3, mt: 3, bgcolor: 'error.light', color: 'error.contrastText', borderRadius: 4 }}>
                        <Typography variant="subtitle2" fontWeight="bold" gutterBottom>First Time Connection?</Typography>
                        <Typography variant="body2">
                            When connecting for the first time, your TV may display a prompt asking you to allow the connection. You MUST accept this prompt using your physical TV remote.
                        </Typography>
                    </Paper>
                </Grid>

                {/* The Remote Interface */}
                <Grid item xs={12} md={7}>
                    <Card elevation={6} sx={{ borderRadius: 8, bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider' }}>
                        <CardContent sx={{ p: 4, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                            <Typography variant="overline" color="text.secondary" sx={{ mb: 2 }}>Infrared / Wi-Fi Controller</Typography>
                            
                            {/* Power & Source */}
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%', maxWidth: 280, mb: 4 }}>
                                <ControlButton code="KEY_POWER" label="Power Toggle" icon={<PowerSettingsNewIcon />} sx={{ bgcolor: 'error.main', color: 'white', '&:hover': { bgcolor: 'error.dark' } }} />
                                <ControlButton code="KEY_SOURCE" label="Input / Source" icon={<LiveTvIcon />} color="primary" />
                            </Box>

                            {/* D-Pad Circle */}
                            <Box sx={{ 
                                position: 'relative', width: 220, height: 220, 
                                borderRadius: '50%', border: '4px solid', borderColor: 'action.hover',
                                display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 4,
                                bgcolor: 'background.default'
                            }}>
                                <ControlButton code="KEY_UP" label="Up" icon={<KeyboardArrowUpIcon fontSize="large" />} sx={{ position: 'absolute', top: 5, boxShadow: 'none', bgcolor: 'transparent' }} />
                                <ControlButton code="KEY_LEFT" label="Left" icon={<KeyboardArrowLeftIcon fontSize="large" />} sx={{ position: 'absolute', left: 5, boxShadow: 'none', bgcolor: 'transparent' }} />
                                <ControlButton code="KEY_ENTER" label="OK" icon={<RadioButtonCheckedIcon fontSize="large" />} sx={{ width: 70, height: 70, bgcolor: 'primary.main', color: 'white', '&:hover': { bgcolor: 'primary.dark' } }} />
                                <ControlButton code="KEY_RIGHT" label="Right" icon={<KeyboardArrowRightIcon fontSize="large" />} sx={{ position: 'absolute', right: 5, boxShadow: 'none', bgcolor: 'transparent' }} />
                                <ControlButton code="KEY_DOWN" label="Down" icon={<KeyboardArrowDownIcon fontSize="large" />} sx={{ position: 'absolute', bottom: 5, boxShadow: 'none', bgcolor: 'transparent' }} />
                            </Box>

                            {/* Back / Home */}
                            <Box sx={{ display: 'flex', justifyContent: 'center', gap: 4, width: '100%', maxWidth: 280, mb: 4 }}>
                                <ControlButton code="KEY_RETURN" label="Back" icon={<KeyboardReturnIcon />} />
                                <ControlButton code="KEY_HOME" label="Smart Hub / Home" icon={<LiveTvIcon fontSize="small"/>} sx={{ border: '2px solid', borderColor: 'primary.main' }} />
                            </Box>

                            {/* Volume & Channel Channel */}
                            <Stack direction="row" spacing={4} sx={{ mb: 4, width: '100%', maxWidth: 280, justifyContent: 'center' }}>
                                <Paper elevation={2} sx={{ p: 1, borderRadius: 8, display: 'flex', flexDirection: 'column', gap: 1, bgcolor: 'action.hover' }}>
                                    <IconButton onClick={() => sendKey('KEY_VOLUP')}><VolumeUpIcon /></IconButton>
                                    <Typography align="center" variant="caption" fontWeight="bold">VOL</Typography>
                                    <IconButton onClick={() => sendKey('KEY_VOLDOWN')}><VolumeDownIcon /></IconButton>
                                </Paper>
                                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <ControlButton code="KEY_MUTE" label="Mute" icon={<VolumeOffIcon />} />
                                </Box>
                                <Paper elevation={2} sx={{ p: 1, borderRadius: 8, display: 'flex', flexDirection: 'column', gap: 1, bgcolor: 'action.hover' }}>
                                    <IconButton onClick={() => sendKey('KEY_CHUP')}><KeyboardArrowUpIcon /></IconButton>
                                    <Typography align="center" variant="caption" fontWeight="bold">CH</Typography>
                                    <IconButton onClick={() => sendKey('KEY_CHDOWN')}><KeyboardArrowDownIcon /></IconButton>
                                </Paper>
                            </Stack>

                            {/* Media Controls */}
                            <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2, width: '100%', maxWidth: 300 }}>
                                <ControlButton code="KEY_REWIND" label="Rewind" icon={<FastRewindIcon />} sx={{ width: 50, height: 50 }} />
                                <ControlButton code="KEY_PLAY" label="Play" icon={<PlayArrowIcon />} sx={{ width: 50, height: 50 }} />
                                <ControlButton code="KEY_PAUSE" label="Pause" icon={<PauseIcon />} sx={{ width: 50, height: 50 }} />
                                <ControlButton code="KEY_STOP" label="Stop" icon={<StopIcon />} sx={{ width: 50, height: 50 }} />
                                <ControlButton code="KEY_FF" label="Fast Forward" icon={<FastForwardIcon />} sx={{ width: 50, height: 50 }} />
                            </Box>

                        </CardContent>
                    </Card>
                </Grid>
            </Grid>
        </Box>
    );
};

export default TvRemote;
