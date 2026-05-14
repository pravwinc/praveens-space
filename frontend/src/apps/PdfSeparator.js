import React, { useState } from 'react';
import {
    Box,
    Typography,
    Paper,
    Button,
    CircularProgress,
    Alert,
    Stack,
    TextField,
    useTheme,
    IconButton,
    Tooltip,
    Grid,
    InputAdornment
} from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import CallSplitIcon from '@mui/icons-material/CallSplit';
import DeleteIcon from '@mui/icons-material/Delete';
import { Description as FileIcon, Visibility as ViewIcon, HelpOutline as HelpIcon, ZoomIn, ZoomOut, RestartAlt } from '@mui/icons-material';

const PdfSeparator = () => {
    const theme = useTheme();
    const [file, setFile] = useState(null);
    const [range, setRange] = useState('');
    const [previewUrl, setPreviewUrl] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [dragActive, setDragActive] = useState(false);
    const [zoom, setZoom] = useState(1);

    const processFile = (selectedFile) => {
        setError('');
        setSuccess('');

        if (selectedFile.type !== 'application/pdf') {
            setError('Please upload a valid PDF file.');
            return;
        }
        if (selectedFile.size > 10 * 1024 * 1024) {
            setError('File size exceeds 10MB limit.');
            return;
        }

        setFile(selectedFile);
        const url = URL.createObjectURL(selectedFile);
        setPreviewUrl(url);
    };

    // Cleanup
    React.useEffect(() => {
        return () => {
            if (previewUrl) URL.revokeObjectURL(previewUrl);
        };
    }, [previewUrl]);

    const handleFileChange = (event) => {
        if (event.target.files[0]) {
            processFile(event.target.files[0]);
        }
    };

    const handleDrag = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') {
            setDragActive(true);
        } else if (e.type === 'dragleave') {
            setDragActive(false);
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            processFile(e.dataTransfer.files[0]);
        }
    };

    const handleSplit = async () => {
        if (!file) return;

        setLoading(true);
        setError('');
        setSuccess('');

        const formData = new FormData();
        formData.append('file', file);
        if (range) {
            formData.append('pages', range);
        }

        try {
            const response = await fetch('/api/pdf/split', {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.detail || 'Failed to separate PDF');
            }

            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `separated_${file.name.replace('.pdf', '')}.zip`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            a.remove();

            setSuccess('PDF separated successfully! ZIP downloaded.');
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Box sx={{ height: { xs: 'auto', md: 'calc(100vh - 100px)' }, minHeight: 'calc(100vh - 100px)', display: 'flex', flexDirection: 'column', p: 2 }}>
            <Box sx={{ mb: 2 }}>
                <Typography variant="body2" color="text.secondary">
                    Split PDF into custom page ranges or individual pages.
                </Typography>
            </Box>

            <Grid container spacing={2} sx={{ flexGrow: 1, height: { xs: 'auto', md: 'calc(100% - 70px)' } }}>
                {/* LEFT PANE: PREVIEW (Conditionally Rendered) */}
                {file && (
                    <Grid item xs={12} md={6} sx={{ height: { xs: '60vh', md: '100%' } }}>
                        <Paper
                            variant="outlined"
                            sx={{
                                height: '100%',
                                bgcolor: '#333',
                                border: '1px solid #444',
                                display: 'flex',
                                flexDirection: 'column',
                                overflow: 'hidden',
                                borderRadius: 2
                            }}
                        >
                            <Box sx={{ p: 1, px: 2, borderBottom: '1px solid', borderColor: '#444', bgcolor: '#222', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <Typography variant="subtitle2" fontWeight="bold" noWrap sx={{ opacity: 0.9, maxWidth: '60%' }}>
                                    {file ? `Preview: ${file.name}` : "Document Preview"}
                                </Typography>
                                {previewUrl && (
                                    <Box sx={{ display: 'flex', alignItems: 'center', bgcolor: '#333', borderRadius: 1.5, border: '1px solid #444' }}>
                                        <Tooltip title="Reset Zoom">
                                            <IconButton size="small" onClick={() => setZoom(1)} sx={{ color: 'inherit' }}><RestartAlt fontSize="small" /></IconButton>
                                        </Tooltip>
                                        <Box sx={{ width: '1px', height: 16, bgcolor: '#555', mx: 0.5 }} />
                                        <IconButton size="small" onClick={() => setZoom(z => Math.max(0.5, z - 0.25))} sx={{ color: 'inherit' }}><ZoomOut fontSize="small" /></IconButton>
                                        <Typography variant="caption" sx={{ minWidth: 40, textAlign: 'center', fontWeight: 600 }}>{Math.round(zoom * 100)}%</Typography>
                                        <IconButton size="small" onClick={() => setZoom(z => Math.min(3, z + 0.25))} sx={{ color: 'inherit' }}><ZoomIn fontSize="small" /></IconButton>
                                    </Box>
                                )}
                            </Box>

                            <Box sx={{ flexGrow: 1, overflow: 'auto', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', bgcolor: '#333' }}>
                                {previewUrl ? (
                                    <Box sx={{
                                        width: '100%',
                                        height: '100%',
                                        minHeight: 800,
                                        transform: `scale(${zoom})`,
                                        transformOrigin: 'top center',
                                        transition: 'transform 0.2s',
                                        display: 'flex', justifyContent: 'center'
                                    }}>
                                        <iframe
                                            src={previewUrl}
                                            title="PDF Preview"
                                            width="100%"
                                            height="100%"
                                            style={{ border: 'none', background: '#fff' }}
                                        />
                                    </Box>
                                ) : (
                                    <Box sx={{ color: 'rgba(255,255,255,0.3)', textAlign: 'center', mt: 10 }}>
                                        <ViewIcon sx={{ fontSize: 64, mb: 1 }} />
                                        <Typography>Upload a PDF to see preview</Typography>
                                    </Box>
                                )}
                            </Box>
                        </Paper>
                    </Grid>
                )}

                {/* RIGHT PANE: CONTROLS */}
                <Grid item xs={12} md={file ? 6 : 12} sx={{ height: { xs: 'auto', md: '100%' }, minHeight: { xs: '60vh', md: 'auto' } }}>
                    <Paper
                        variant="outlined"
                        sx={{
                            height: '100%',
                            display: 'flex',
                            flexDirection: 'column',
                            borderRadius: 2,
                            overflow: 'hidden'
                        }}
                    >
                        {/* Drop / File Info */}
                        <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
                            {!file ? (
                                <Box
                                    onDragEnter={handleDrag}
                                    onDragLeave={handleDrag}
                                    onDragOver={handleDrag}
                                    onDrop={handleDrop}
                                    onClick={() => document.getElementById('split-upload').click()}
                                    sx={{
                                        p: 3,
                                        border: `2px dashed ${dragActive ? theme.palette.primary.main : theme.palette.divider}`,
                                        borderRadius: 2,
                                        textAlign: 'center',
                                        bgcolor: dragActive ? 'action.hover' : 'background.default',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s',
                                        minHeight: 300,
                                        display: 'flex',
                                        flexDirection: 'column',
                                        justifyContent: 'center',
                                        alignItems: 'center'
                                    }}
                                >
                                    <input
                                        accept="application/pdf"
                                        style={{ display: 'none' }}
                                        id="split-upload"
                                        type="file"
                                        onChange={handleFileChange}
                                    />
                                    <CloudUploadIcon color={dragActive ? "primary" : "action"} fontSize="large" sx={{ mb: 1, transform: 'scale(1.5)' }} />
                                    <Typography variant="h6" fontWeight="bold">Click or Drop PDF here</Typography>
                                </Box>
                            ) : (
                                <Stack direction="row" alignItems="center" spacing={2} sx={{ p: 2, bgcolor: 'action.hover', borderRadius: 2 }}>
                                    <PictureAsPdfIcon color="error" fontSize="large" />
                                    <Box sx={{ flexGrow: 1, overflow: 'hidden' }}>
                                        <Typography variant="subtitle2" noWrap>{file.name}</Typography>
                                        <Typography variant="caption" color="text.secondary">{(file.size / 1024 / 1024).toFixed(2)} MB</Typography>
                                    </Box>
                                    <IconButton onClick={() => { setFile(null); setPreviewUrl(null); }} size="small">
                                        <DeleteIcon />
                                    </IconButton>
                                </Stack>
                            )}
                        </Box>

                        {/* Settings */}
                        <Box sx={{ p: 3, flexGrow: 1, overflow: 'auto' }}>
                            <Typography variant="subtitle2" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                Separation Settings
                                <Tooltip title="Format: '1-3, 5, 8-9'. Leave empty to split every page.">
                                    <HelpIcon fontSize="small" color="disabled" style={{ cursor: 'pointer' }} />
                                </Tooltip>
                            </Typography>

                            <TextField
                                fullWidth
                                label="Page Ranges"
                                placeholder="e.g. 1-3, 5, 7-10"
                                value={range}
                                onChange={(e) => setRange(e.target.value)}
                                helperText="Leave empty to extract all pages individually."
                                disabled={!file}
                                InputProps={{
                                    startAdornment: <InputAdornment position="start"><CallSplitIcon fontSize="small" /></InputAdornment>,
                                }}
                                sx={{ mb: 2 }}
                            />

                            {error && <Alert severity="error" sx={{ mb: 2, fontSize: '0.85rem' }}>{error}</Alert>}
                            {success && <Alert severity="success" sx={{ mb: 2, fontSize: '0.85rem' }}>{success}</Alert>}
                        </Box>

                        <Box sx={{ p: 2, borderTop: '1px solid', borderColor: 'divider', bgcolor: 'background.default' }}>
                            <Button
                                fullWidth
                                variant="contained"
                                size="large"
                                startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <CallSplitIcon />}
                                onClick={handleSplit}
                                disabled={loading || !file}
                            >
                                {loading ? 'Processing...' : 'Separate PDF'}
                            </Button>
                        </Box>
                    </Paper>
                </Grid>
            </Grid>
        </Box>
    );
};

export default PdfSeparator;
