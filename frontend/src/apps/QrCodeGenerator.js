import React, { useState, useEffect } from 'react';
import {
    Box, Typography, TextField, Button, Paper, Grid, MenuItem, Select,
    FormControl, InputLabel, IconButton, Tooltip, Divider, Card, CardContent,
    Tabs, Tab, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
    Dialog, DialogTitle, DialogContent, DialogActions
} from '@mui/material';
import {
    Download as DownloadIcon,
    Palette as PaletteIcon,
    FormatColorFill as ColorIcon,
    Save as SaveIcon,
    Delete as DeleteIcon,
    OpenInNew as OpenInNewIcon,
    Check as CheckIcon
} from '@mui/icons-material';

const QrCodeGenerator = () => {
    const [tab, setTab] = useState(0);

    // Generator State
    const [text, setText] = useState('https://efficiencyapps.com');
    const [size, setSize] = useState(256);
    const [fgColor, setFgColor] = useState('#000000');
    const [bgColor, setBgColor] = useState('#ffffff');
    const [level, setLevel] = useState('H'); // Error correction level
    const [margin, setMargin] = useState(4); // Default 4 module margin
    const [expiryDate, setExpiryDate] = useState('');

    // Saved QR Codes State
    const [savedQrs, setSavedQrs] = useState([]);
    const [isSaving, setIsSaving] = useState(false);
    const [saved, setSaved] = useState(false);

    useEffect(() => {
        if (tab === 1) {
            fetchSavedQrs();
        }
    }, [tab]);

    const fetchSavedQrs = async () => {
        try {
            const res = await fetch('/api/qr', {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` }
            });
            if (res.ok) {
                const data = await res.json();
                setSavedQrs(data);
            }
        } catch (e) {
            console.error("Failed to fetch saved QRs", e);
        }
    };

    // Quickchart URL generator
    const computeQrUrl = (content, fg, bg, sz, lvl, mrg) => {
        const encodedText = encodeURIComponent(content || ' ');
        const darkHex = (fg || '#000000').replace('#', '');
        const lightHex = (bg || '#ffffff').replace('#', '');
        return `https://quickchart.io/qr?text=${encodedText}&size=${sz}&dark=${darkHex}&light=${lightHex}&margin=${mrg}&ecLevel=${lvl}`;
    };

    const handleDownload = async (urlToDownload, filename) => {
        try {
            const response = await fetch(urlToDownload);
            const blob = await response.blob();
            const objectUrl = window.URL.createObjectURL(blob);
            let downloadLink = document.createElement("a");
            downloadLink.href = objectUrl;
            downloadLink.download = filename;
            document.body.appendChild(downloadLink);
            downloadLink.click();
            document.body.removeChild(downloadLink);
            window.URL.revokeObjectURL(objectUrl);
        } catch (e) {
            window.open(urlToDownload, '_blank');
        }
    };

    const handleSaveDynamic = async () => {
        if (!text.startsWith('http')) {
            alert("Dynamic QR Codes must be valid URLs (e.g. https://example.com)");
            return;
        }

        setIsSaving(true);
        try {
            const payload = {
                target_url: text,
                fg_color: fgColor,
                bg_color: bgColor,
                expiry_date: expiryDate ? new Date(expiryDate).toISOString() : null
            };

            const res = await fetch('/api/qr', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('authToken')}`
                },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                setSaved(true);
                setTimeout(() => {
                    setSaved(false);
                    setTab(1); // Switch to saved list
                }, 1000);
            } else {
                const err = await res.json();
                alert(`Error: ${err.detail}`);
            }
        } catch (e) {
            alert("Network error: Could not save QR Code.");
        }
        setIsSaving(false);
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this dynamic QR code? Any printed versions will silently stop working immediately.")) return;

        try {
            const res = await fetch(`/api/qr/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` }
            });
            if (res.ok) {
                fetchSavedQrs();
            }
        } catch (e) { }
    };

    const presetColors = [
        { fg: '#000000', bg: '#ffffff', name: 'Classic Black' },
        { fg: '#0b3d91', bg: '#ffffff', name: 'Navy Blue' },
        { fg: '#ffffff', bg: '#00f2ff', name: 'Cyberpunk' },
        { fg: '#4caf50', bg: '#ffffff', name: 'Green Nature' },
        { fg: '#d32f2f', bg: '#ffffff', name: 'Crimson Red' },
    ];

    const redirectBaseUrl = `${window.location.protocol}//${window.location.host}/api/q/`;

    return (
        <Box sx={{ maxWidth: 1000, mx: 'auto', mt: 4 }}>
            <Tabs value={tab} onChange={(e, v) => setTab(v)} sx={{ mb: 4 }}>
                <Tab label="Create New QR Code" />
                <Tab label="Manage Saved QRs" />
            </Tabs>

            {tab === 0 && (
                <Grid container spacing={4}>
                    {/* Controls Column */}
                    <Grid item xs={12} md={7}>
                        <Paper elevation={3} sx={{ p: 4, borderRadius: 3, mb: 3 }}>
                            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                Content & Target
                            </Typography>
                            <Divider sx={{ mb: 3 }} />

                            <TextField
                                fullWidth
                                label="URL or Text Content"
                                variant="outlined"
                                value={text}
                                onChange={(e) => setText(e.target.value)}
                                multiline
                                rows={2}
                                sx={{ mb: 3 }}
                                placeholder="Enter a URL to save dynamically, or plain text..."
                            />

                            <TextField
                                fullWidth
                                label="Expiry Date (Optional)"
                                type="datetime-local"
                                InputLabelProps={{ shrink: true }}
                                value={expiryDate}
                                onChange={(e) => setExpiryDate(e.target.value)}
                                helperText="Leave empty for never. If set, the QR code will show an error page after this date."
                                sx={{ mb: 4 }}
                            />

                            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 4 }}>
                                <PaletteIcon fontSize="small" /> Design & Colors
                            </Typography>
                            <Divider sx={{ mb: 3 }} />

                            <Grid container spacing={3}>
                                <Grid item xs={12} sm={6}>
                                    <Typography gutterBottom>Foreground Color</Typography>
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                        <input
                                            type="color"
                                            value={fgColor}
                                            onChange={(e) => setFgColor(e.target.value)}
                                            style={{ width: 40, height: 40, padding: 0, border: 'none', borderRadius: 8, cursor: 'pointer' }}
                                        />
                                        <TextField size="small" value={fgColor} onChange={(e) => setFgColor(e.target.value)} />
                                    </Box>
                                </Grid>
                                <Grid item xs={12} sm={6}>
                                    <Typography gutterBottom>Background Color</Typography>
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                        <input
                                            type="color"
                                            value={bgColor}
                                            onChange={(e) => setBgColor(e.target.value)}
                                            style={{ width: 40, height: 40, padding: 0, border: 'none', borderRadius: 8, cursor: 'pointer' }}
                                        />
                                        <TextField size="small" value={bgColor} onChange={(e) => setBgColor(e.target.value)} />
                                    </Box>
                                </Grid>

                                <Grid item xs={12}>
                                    <Typography variant="body2" color="text.secondary" gutterBottom>Preset Themes</Typography>
                                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                                        {presetColors.map((preset, idx) => (
                                            <Tooltip key={idx} title={preset.name}>
                                                <IconButton
                                                    onClick={() => { setFgColor(preset.fg); setBgColor(preset.bg); }}
                                                    sx={{
                                                        bgcolor: preset.bg,
                                                        color: preset.fg,
                                                        border: '2px solid',
                                                        borderColor: preset.fg,
                                                        '&:hover': { bgcolor: preset.bg }
                                                    }}
                                                >
                                                    <ColorIcon />
                                                </IconButton>
                                            </Tooltip>
                                        ))}
                                    </Box>
                                </Grid>
                            </Grid>

                            {/* Advanced Settings */}
                            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 5 }}>
                                Level & Margin
                            </Typography>
                            <Divider sx={{ mb: 3 }} />

                            <Grid container spacing={2}>
                                <Grid item xs={6}>
                                    <FormControl fullWidth size="small">
                                        <InputLabel>Error Correction</InputLabel>
                                        <Select value={level} label="Error Correction" onChange={(e) => setLevel(e.target.value)}>
                                            <MenuItem value="L">Low (7%)</MenuItem>
                                            <MenuItem value="M">Medium (15%)</MenuItem>
                                            <MenuItem value="Q">Quartile (25%)</MenuItem>
                                            <MenuItem value="H">High (30%)</MenuItem>
                                        </Select>
                                    </FormControl>
                                </Grid>
                                <Grid item xs={6}>
                                    <Button
                                        fullWidth variant="outlined"
                                        onClick={() => setMargin(margin === 4 ? 0 : 4)}
                                        color={margin > 0 ? "primary" : "inherit"}
                                        sx={{ height: '100%' }}
                                    >
                                        {margin > 0 ? "Margin: ON" : "Margin: OFF"}
                                    </Button>
                                </Grid>
                            </Grid>
                        </Paper>
                    </Grid>

                    {/* Preview Column */}
                    <Grid item xs={12} md={5}>
                        <Card elevation={4} sx={{ borderRadius: 4, position: 'sticky', top: 100 }}>
                            <CardContent sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', p: 4 }}>
                                <Typography variant="h6" gutterBottom color="text.secondary">Live Preview</Typography>

                                <Box
                                    sx={{
                                        p: 3,
                                        bgcolor: bgColor,
                                        borderRadius: 2,
                                        boxShadow: '0px 10px 30px rgba(0,0,0,0.1)',
                                        mt: 2, mb: 4,
                                        display: 'flex', justifyContent: 'center', alignItems: 'center',
                                        minHeight: 250, minWidth: 250
                                    }}
                                >
                                    <img
                                        src={computeQrUrl(text, fgColor, bgColor, size, level, margin)}
                                        alt="QR Preview"
                                        width={200}
                                        style={{ display: 'block' }}
                                    />
                                </Box>

                                <Typography variant="body2" color="text.secondary" align="center" sx={{ mb: 3 }}>
                                    If you save this as a <b>Dynamic QR Code</b>, its destination can be updated and tracked later.
                                </Typography>

                                <Button
                                    variant="contained"
                                    color="secondary"
                                    size="large"
                                    fullWidth
                                    startIcon={saved ? <CheckIcon /> : <SaveIcon />}
                                    onClick={handleSaveDynamic}
                                    disabled={!text || isSaving || saved}
                                    sx={{ borderRadius: 2, py: 1.2, fontWeight: 700, mb: 2 }}
                                >
                                    {isSaving ? "Saving..." : saved ? "Saved" : "Save Dynamic QR"}
                                </Button>

                                <Button
                                    variant="outlined"
                                    fullWidth
                                    startIcon={<DownloadIcon />}
                                    onClick={() => handleDownload(computeQrUrl(text, fgColor, bgColor, size, level, margin), `qr-code-${Date.now()}.png`)}
                                    disabled={!text}
                                >
                                    Download Static Only
                                </Button>
                            </CardContent>
                        </Card>
                    </Grid>
                </Grid>
            )}

            {tab === 1 && (
                <Paper elevation={2} sx={{ borderRadius: 2, overflow: 'hidden' }}>
                    <TableContainer>
                        <Table>
                            <TableHead sx={{ bgcolor: 'background.default' }}>
                                <TableRow>
                                    <TableCell>Preview</TableCell>
                                    <TableCell>Target URL</TableCell>
                                    <TableCell>Short Code</TableCell>
                                    <TableCell>Expiry</TableCell>
                                    <TableCell align="right">Actions</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {savedQrs.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                                            <Typography color="text.secondary">No dynamic QR codes saved yet.</Typography>
                                        </TableCell>
                                    </TableRow>
                                ) : savedQrs.map((qr) => {
                                    const dynamicUrl = redirectBaseUrl + qr.code;
                                    const imgUrl = computeQrUrl(dynamicUrl, qr.fg_color, qr.bg_color, 150, 'H', 2);

                                    const isExpired = qr.expiry_date && new Date(qr.expiry_date) < new Date();

                                    return (
                                        <TableRow key={qr.id}>
                                            <TableCell>
                                                <img src={imgUrl} alt={qr.code} width="60" style={{ borderRadius: 6, border: '1px solid #ddd' }} />
                                            </TableCell>
                                            <TableCell>
                                                <Typography noWrap sx={{ maxWidth: 200 }} title={qr.target_url}>
                                                    {qr.target_url}
                                                </Typography>
                                                <Typography variant="caption" color="text.secondary">
                                                    Created: {new Date(qr.created_at).toLocaleDateString()}
                                                </Typography>
                                            </TableCell>
                                            <TableCell>
                                                <b>{qr.code}</b>
                                            </TableCell>
                                            <TableCell>
                                                {qr.expiry_date ? (
                                                    <Typography color={isExpired ? "error" : "inherit"}>
                                                        {new Date(qr.expiry_date).toLocaleDateString()} {isExpired && "(Expired)"}
                                                    </Typography>
                                                ) : "Never"}
                                            </TableCell>
                                            <TableCell align="right">
                                                <Tooltip title="Test Link">
                                                    <IconButton onClick={() => window.open(dynamicUrl, '_blank')}>
                                                        <OpenInNewIcon />
                                                    </IconButton>
                                                </Tooltip>
                                                <Tooltip title="Download Image">
                                                    <IconButton color="primary" onClick={() => handleDownload(imgUrl, `qr-${qr.code}.png`)}>
                                                        <DownloadIcon />
                                                    </IconButton>
                                                </Tooltip>
                                                <Tooltip title="Delete">
                                                    <IconButton color="error" onClick={() => handleDelete(qr.id)}>
                                                        <DeleteIcon />
                                                    </IconButton>
                                                </Tooltip>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    </TableContainer>
                </Paper>
            )}
        </Box>
    );
};

export default QrCodeGenerator;
