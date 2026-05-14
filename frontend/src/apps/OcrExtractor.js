import React, { useState, useRef } from 'react';
import {
    Box, Button, Typography, Paper, TextField, CircularProgress, Alert,
    Tabs, Tab, Grid, Chip, Stack, IconButton, Table, TableBody,
    TableCell, TableContainer, TableHead, TableRow, Tooltip, Collapse,
    Divider
} from '@mui/material';
import {
    UploadFile as UploadIcon,
    TextFields as TextIcon,
    ContentCopy as CopyIcon,
    AutoFixHigh as MagicIcon,
    Add as AddIcon,
    Delete as DeleteIcon,
    ZoomIn, ZoomOut, RestartAlt,
    ExpandMore, ExpandLess,
    Description as FileIcon,
    Check as CheckIcon
} from '@mui/icons-material';
import ReactCrop from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';

const OcrExtractor = () => {
    const [tab, setTab] = useState(0); // 0: Standard, 1: Smart
    const [file, setFile] = useState(null);
    const [previewData, setPreviewData] = useState(null);
    const [activePageIndex, setActivePageIndex] = useState(0);
    const [crop, setCrop] = useState({ unit: '%', width: 100, height: 100, x: 0, y: 0 });
    const [completedCrop, setCompletedCrop] = useState(null);
    const [extractedText, setExtractedText] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [zoom, setZoom] = useState(1);

    // Smart OCR State
    const [smartKeys, setSmartKeys] = useState(['Invoice Number', 'Date', 'Total', 'Tax', 'Vendor']);
    const [newKey, setNewKey] = useState('');
    const [apiKey, setApiKey] = useState('');
    const [smartResults, setSmartResults] = useState(null);
    const [showSmartKeys, setShowSmartKeys] = useState(true);
    const [copiedText, setCopiedText] = useState(false);
    const [copiedJson, setCopiedJson] = useState(false);

    const imgRef = useRef(null);
    const scrollContainerRef = useRef(null);

    const handleFileUpload = async (e) => {
        const uploadedFile = e.target.files[0];
        if (!uploadedFile) return;

        setFile(uploadedFile);
        setError('');
        setLoading(true);
        setExtractedText('');
        setSmartResults(null);
        setCompletedCrop(null);
        setPreviewData(null);
        setZoom(1);

        try {
            const formData = new FormData();
            formData.append('file', uploadedFile);

            const response = await fetch('/api/ocr/preview', {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.detail || 'Failed to load preview');
            }

            const data = await response.json();
            if (data.pages && data.pages.length > 0) {
                setPreviewData(data);
                setActivePageIndex(0);
            } else {
                throw new Error('No pages found in preview');
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    // Calculate perfect fit once the image physically loads into the DOM
    const handleImageLoad = (e) => {
        if (scrollContainerRef.current) {
            // Get the fixed width of our container (minus padding)
            const containerWidth = scrollContainerRef.current.clientWidth - 40;
            const imgNaturalWidth = e.target.naturalWidth;

            if (imgNaturalWidth > 0) {
                let optimalZoom = containerWidth / imgNaturalWidth;
                // Cap zoom at 100% so tiny images aren't stretched
                if (optimalZoom > 1) optimalZoom = 1;
                setZoom(optimalZoom);
            }
        }
    };

    const handleStandardExtract = async () => {
        if (!previewData || !imgRef.current) return;
        setLoading(true);
        setError('');

        try {
            const imageToExtract = await getCroppedImg(imgRef.current, completedCrop, file);
            const formData = new FormData();
            formData.append('file', imageToExtract);

            const response = await fetch('/api/ocr/extract', { method: 'POST', body: formData });
            if (!response.ok) throw new Error('Extraction failed');

            const data = await response.json();
            setExtractedText(data.text);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleSmartExtract = async () => {
        if (!previewData || !imgRef.current) return;
        if (smartKeys.length === 0) { setError("Please add at least one key to extract."); return; }

        setLoading(true);
        setError('');

        try {
            const imageToExtract = await getCroppedImg(imgRef.current, completedCrop, file);
            const formData = new FormData();
            formData.append('file', imageToExtract);
            formData.append('keys', JSON.stringify(smartKeys));
            if (apiKey) formData.append('api_key', apiKey);

            const response = await fetch('/api/ocr/smart-extract', { method: 'POST', body: formData });
            if (!response.ok) throw new Error('Smart extraction failed');

            const data = await response.json();
            setSmartResults(data.extracted);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const getCroppedImg = async (image, crop, originalFile) => {
        if (!crop || !crop.width || !crop.height) {
            const response = await fetch(previewData.pages[activePageIndex].image_data);
            const blob = await response.blob();
            return new File([blob], "full_page.jpg", { type: "image/jpeg" });
        }

        // completedCrop is now guaranteed to be a PercentCrop because we set it inside onComplete
        const pctCrop = crop;

        const intrinsicWidth = image.naturalWidth;
        const intrinsicHeight = image.naturalHeight;

        const cropX = (pctCrop.x / 100) * intrinsicWidth;
        const cropY = (pctCrop.y / 100) * intrinsicHeight;
        const cropWidth = (pctCrop.width / 100) * intrinsicWidth;
        const cropHeight = (pctCrop.height / 100) * intrinsicHeight;

        const canvas = document.createElement('canvas');
        canvas.width = cropWidth;
        canvas.height = cropHeight;
        const ctx = canvas.getContext('2d');

        ctx.drawImage(
            image,
            cropX,
            cropY,
            cropWidth,
            cropHeight,
            0,
            0,
            cropWidth,
            cropHeight
        );

        return new Promise((resolve) => {
            canvas.toBlob((blob) => {
                resolve(new File([blob], 'cropped.jpg', { type: 'image/jpeg' }));
            }, 'image/jpeg', 0.95);
        });
    };

    const addKey = () => {
        if (newKey && !smartKeys.includes(newKey)) {
            setSmartKeys([...smartKeys, newKey]);
            setNewKey('');
        }
    };

    const resetZoom = () => {
        if (scrollContainerRef.current && imgRef.current) {
            const containerWidth = scrollContainerRef.current.clientWidth - 40;
            const imgNaturalWidth = imgRef.current.naturalWidth;
            let optimalZoom = containerWidth / imgNaturalWidth;
            if (optimalZoom > 1) optimalZoom = 1;
            setZoom(optimalZoom);
        }
    };

    return (
        <Box sx={{ height: { xs: 'auto', md: 'calc(100vh - 100px)' }, minHeight: 'calc(100vh - 100px)', display: 'flex', flexDirection: 'column', p: 2 }}>
            <Box sx={{ mb: 2 }}>
                <Typography variant="body2" color="text.secondary">
                    Extract text or specific data fields from PDF, Images, Word, or Excel files.
                </Typography>
            </Box>

            {/* Main Split Layout */}
            <Grid container spacing={2} sx={{ flexGrow: 1, height: { xs: 'auto', md: 'calc(100% - 70px)' } }}>

                {/* LEFT PANE: PREVIEWER */}
                {file && (
                    <Grid item xs={12} md={6} sx={{ height: { xs: '60vh', md: '100%' }, display: 'flex', flexDirection: 'column' }}>
                        <Paper
                            elevation={3}
                            sx={{
                                flexGrow: 1,
                                bgcolor: '#1e1e1e',
                                display: 'flex',
                                flexDirection: 'column',
                                overflow: 'hidden',
                                borderRadius: 2,
                                border: '1px solid #333'
                            }}
                        >
                            {/* Toolbar */}
                            <Box sx={{ p: 1.5, borderBottom: '1px solid', borderColor: '#333', bgcolor: '#121212', display: 'flex', alignItems: 'center', gap: 2 }}>
                                <Button component="label" variant="contained" size="small" startIcon={<UploadIcon />} sx={{ bgcolor: 'rgba(255,255,255,0.1)', '&:hover': { bgcolor: 'rgba(255,255,255,0.2)' }, whiteSpace: 'nowrap' }}>
                                    Change File
                                    <input type="file" hidden accept="image/*,.pdf,.docx,.doc,.xlsx,.xls" onChange={handleFileUpload} />
                                </Button>

                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, overflow: 'hidden', flexGrow: 1, color: '#e0e0e0' }}>
                                    <FileIcon fontSize="small" sx={{ opacity: 0.7 }} />
                                    <Typography variant="body2" noWrap sx={{ fontWeight: 500 }}>{file.name}</Typography>
                                </Box>

                                {previewData && (
                                    <Paper variant="outlined" sx={{ display: 'flex', alignItems: 'center', bgcolor: '#222', borderColor: '#444', color: '#fff', borderRadius: 1.5 }}>
                                        <Tooltip title="Fit to View">
                                            <IconButton size="small" onClick={resetZoom} sx={{ color: 'inherit' }}>
                                                <RestartAlt fontSize="small" />
                                            </IconButton>
                                        </Tooltip>
                                        <Divider orientation="vertical" flexItem sx={{ borderColor: '#444' }} />
                                        <IconButton size="small" onClick={() => setZoom(z => Math.max(0.05, z - 0.1))} sx={{ color: 'inherit' }}>
                                            <ZoomOut fontSize="small" />
                                        </IconButton>
                                        <Typography variant="caption" sx={{ minWidth: 45, textAlign: 'center', fontWeight: 600 }}>
                                            {Math.round(zoom * 100)}%
                                        </Typography>
                                        <IconButton size="small" onClick={() => setZoom(z => Math.min(3, z + 0.1))} sx={{ color: 'inherit' }}>
                                            <ZoomIn fontSize="small" />
                                        </IconButton>
                                    </Paper>
                                )}
                            </Box>

                            {/* File Preview Area - LOCKED SIZE WITH ABSOLUTE POSITIONING */}
                            <Box sx={{ flexGrow: 1, position: 'relative', bgcolor: '#1e1e1e' }}>
                                <Box
                                    ref={scrollContainerRef}
                                    sx={{
                                        position: 'absolute', // Prevents image from stretching parent
                                        top: 0, left: 0, right: 0, bottom: 0,
                                        overflow: 'auto', // Independent scrollbars
                                        p: 2,
                                        display: 'flex',
                                        justifyContent: 'center',
                                        alignItems: 'flex-start'
                                    }}
                                >
                                    {!previewData ? (
                                        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: 0.6, color: '#fff', height: '100%' }}>
                                            <CircularProgress color="inherit" />
                                            <Typography sx={{ mt: 2 }}>Processing Document...</Typography>
                                        </Box>
                                    ) : (
                                        <ReactCrop
                                            crop={crop}
                                            onChange={(c, pc) => setCrop(pc)}
                                            onComplete={(c, pc) => setCompletedCrop(pc)}
                                            style={{ maxWidth: 'none', alignSelf: 'flex-start' }}
                                        >
                                            <img
                                                ref={imgRef}
                                                src={previewData.pages[activePageIndex].image_data}
                                                alt="Page"
                                                onLoad={handleImageLoad}
                                                style={{
                                                    width: `${previewData.pages[activePageIndex].width * zoom}px`,
                                                    height: `${previewData.pages[activePageIndex].height * zoom}px`,
                                                    maxWidth: 'none',
                                                    boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
                                                    borderRadius: 4,
                                                    display: 'block'
                                                }}
                                            />
                                        </ReactCrop>
                                    )}
                                </Box>
                            </Box>

                            {/* Pagination Footer */}
                            {previewData && previewData.pages.length > 1 && (
                                <Box sx={{ p: 1, borderTop: '1px solid', borderColor: '#333', bgcolor: '#121212', display: 'flex', justifyContent: 'center', gap: 2, color: '#fff' }}>
                                    <Button disabled={activePageIndex === 0} onClick={() => { setActivePageIndex(p => p - 1); setZoom(1); }} size="small" sx={{ color: '#fff' }}>Previous</Button>
                                    <Typography variant="body2" sx={{ alignSelf: 'center', fontWeight: 600 }}>Page {activePageIndex + 1} of {previewData.pages.length}</Typography>
                                    <Button disabled={activePageIndex === previewData.pages.length - 1} onClick={() => { setActivePageIndex(p => p + 1); setZoom(1); }} size="small" sx={{ color: '#fff' }}>Next</Button>
                                </Box>
                            )}
                        </Paper>
                    </Grid>
                )}

                {/* RIGHT PANE: CONTROLS & RESULTS */}
                <Grid item xs={12} md={file ? 6 : 12} sx={{ height: { xs: 'auto', md: '100%' }, minHeight: { xs: '60vh', md: 'auto' }, display: 'flex', flexDirection: 'column' }}>
                    <Paper
                        elevation={file ? 3 : 0}
                        variant={file ? "elevation" : "outlined"}
                        sx={{
                            flexGrow: 1,
                            display: 'flex',
                            flexDirection: 'column',
                            borderRadius: 2,
                            overflow: 'hidden'
                        }}
                    >
                        {!file && (
                            <Box sx={{ p: 4, flexGrow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', bgcolor: 'background.paper', borderBottom: '1px solid', borderColor: 'divider' }}>
                                <UploadIcon sx={{ fontSize: 72, mb: 3, color: 'primary.main', opacity: 0.8 }} />
                                <Typography variant="h5" fontWeight="bold" gutterBottom>
                                    Start OCR Extraction
                                </Typography>
                                <Typography variant="body1" color="text.secondary" align="center" sx={{ maxWidth: 450, mb: 4 }}>
                                    Upload an image, PDF, Word, or Excel file to extract text or data fields automatically.
                                </Typography>
                                <Button component="label" variant="contained" size="large" startIcon={<UploadIcon />} sx={{ px: 4, py: 1.5, borderRadius: 2 }}>
                                    Select Document
                                    <input type="file" hidden accept="image/*,.pdf,.docx,.doc,.xlsx,.xls" onChange={handleFileUpload} />
                                </Button>
                            </Box>
                        )}

                        {file && (
                            <>
                                <Tabs
                                    value={tab}
                                    onChange={(e, v) => setTab(v)}
                                    variant="fullWidth"
                                    sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'background.paper' }}
                                >
                                    <Tab icon={<TextIcon fontSize="small" />} label="Standard Extractor" iconPosition="start" sx={{ fontWeight: 600 }} />
                                    <Tab icon={<MagicIcon fontSize="small" />} label="Smart Fields" iconPosition="start" sx={{ fontWeight: 600 }} />
                                </Tabs>

                                {/* Scrollable Content Area - LOCKED SIZE WITH ABSOLUTE POSITIONING */}
                                <Box sx={{ flexGrow: 1, position: 'relative' }}>
                                    <Box sx={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'auto', p: 3, bgcolor: 'background.default' }}>
                                        {/* TAB 0: Standard OCR */}
                                        {tab === 0 && (
                                            <Stack spacing={2} sx={{ height: '100%' }}>
                                                <Alert severity="info" sx={{ borderRadius: 2 }}>
                                                    Draw a box on the document preview to extract specific text, or extract everything by default.
                                                </Alert>

                                                <Paper variant="outlined" sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', borderRadius: 2, overflow: 'hidden', minHeight: 300 }}>
                                                    <Box sx={{ p: 1.5, bgcolor: 'action.hover', borderBottom: '1px solid', borderColor: 'divider', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                        <Typography variant="subtitle2" fontWeight="700">Extraction Result</Typography>
                                                        {extractedText && (
                                                            <Box sx={{ display: 'flex', gap: 1 }}>
                                                                <Button size="small" startIcon={copiedText ? <CheckIcon color="success" /> : <CopyIcon />} onClick={() => {
                                                                    navigator.clipboard.writeText(extractedText);
                                                                    setCopiedText(true);
                                                                    setTimeout(() => setCopiedText(false), 2000);
                                                                }}>
                                                                    {copiedText ? 'Copied' : 'Copy'}
                                                                </Button>
                                                                <Button size="small" color="error" startIcon={<DeleteIcon />} onClick={() => setExtractedText('')}>
                                                                    Clear
                                                                </Button>
                                                            </Box>
                                                        )}
                                                    </Box>
                                                    <TextField
                                                        multiline
                                                        fullWidth
                                                        value={extractedText}
                                                        placeholder="Extracted text will appear here..."
                                                        sx={{
                                                            flexGrow: 1,
                                                            '& .MuiInputBase-root': {
                                                                height: '100%',
                                                                alignItems: 'flex-start',
                                                                fontFamily: 'monospace',
                                                                fontSize: '0.9rem',
                                                                overflowY: 'auto'
                                                            },
                                                            '& .MuiOutlinedInput-notchedOutline': { border: 'none' }
                                                        }}
                                                    />
                                                </Paper>
                                            </Stack>
                                        )}

                                        {/* TAB 1: Smart OCR */}
                                        {tab === 1 && (
                                            <Stack spacing={3}>
                                                <Alert severity="success" icon={<MagicIcon />} sx={{ borderRadius: 2 }}>
                                                    Define keys (e.g., "Total", "Date") to automatically find and align their values from the document.
                                                </Alert>

                                                <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                                                    <Typography variant="subtitle2" fontWeight="700" sx={{ mb: 1 }}>AI Configuration</Typography>
                                                    <TextField
                                                        size="small"
                                                        fullWidth
                                                        type="password"
                                                        label="OpenAI API Key (Required for Rossum-Style Analysis)"
                                                        value={apiKey}
                                                        onChange={(e) => setApiKey(e.target.value)}
                                                        sx={{ mb: 2 }}
                                                    />
                                                </Paper>

                                                <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1, cursor: 'pointer' }} onClick={() => setShowSmartKeys(!showSmartKeys)}>
                                                        <Typography variant="subtitle2" fontWeight="700">Target Fields ({smartKeys.length})</Typography>
                                                        <IconButton size="small">{showSmartKeys ? <ExpandLess /> : <ExpandMore />}</IconButton>
                                                    </Box>

                                                    <Collapse in={showSmartKeys}>
                                                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
                                                            {smartKeys.map(k => (
                                                                <Chip
                                                                    key={k}
                                                                    label={k}
                                                                    size="small"
                                                                    onDelete={() => setSmartKeys(smartKeys.filter(key => key !== k))}
                                                                    sx={{ fontWeight: 500 }}
                                                                />
                                                            ))}
                                                        </Box>
                                                        <Stack direction="row" spacing={1}>
                                                            <TextField
                                                                size="small"
                                                                fullWidth
                                                                placeholder="Add new field (e.g., PO Number)"
                                                                value={newKey}
                                                                onChange={(e) => setNewKey(e.target.value)}
                                                                onKeyPress={(e) => e.key === 'Enter' && addKey()}
                                                            />
                                                            <Button variant="contained" disableElevation onClick={addKey}><AddIcon /></Button>
                                                        </Stack>
                                                    </Collapse>
                                                </Paper>

                                                {smartResults && (
                                                    <Box>
                                                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                                                            <Typography variant="subtitle2" fontWeight="700">Extracted Data</Typography>
                                                            <Box sx={{ display: 'flex', gap: 1 }}>
                                                                <Button size="small" startIcon={copiedJson ? <CheckIcon color="success" /> : <CopyIcon />} onClick={() => {
                                                                    navigator.clipboard.writeText(JSON.stringify(smartResults, null, 2));
                                                                    setCopiedJson(true);
                                                                    setTimeout(() => setCopiedJson(false), 2000);
                                                                }}>
                                                                    {copiedJson ? 'Copied' : 'Copy JSON'}
                                                                </Button>
                                                                <Button size="small" color="error" startIcon={<DeleteIcon />} onClick={() => setSmartResults(null)}>
                                                                    Clear
                                                                </Button>
                                                            </Box>
                                                        </Box>
                                                        <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
                                                            <Table size="small">
                                                                <TableHead sx={{ bgcolor: 'action.hover' }}>
                                                                    <TableRow>
                                                                        <TableCell sx={{ fontWeight: 600 }}>Field</TableCell>
                                                                        <TableCell sx={{ fontWeight: 600 }}>Value</TableCell>
                                                                    </TableRow>
                                                                </TableHead>
                                                                <TableBody>
                                                                    {Object.entries(smartResults).map(([key, value]) => (
                                                                        <TableRow key={key}>
                                                                            <TableCell component="th" scope="row" sx={{ color: 'text.secondary' }}>{key}</TableCell>
                                                                            <TableCell sx={{ fontWeight: 600, fontFamily: 'monospace', fontSize: '0.9rem' }}>
                                                                                {value || <Typography variant="caption" color="text.disabled" fontStyle="italic">Not Found</Typography>}
                                                                            </TableCell>
                                                                        </TableRow>
                                                                    ))}
                                                                </TableBody>
                                                            </Table>
                                                        </TableContainer>
                                                    </Box>
                                                )}
                                            </Stack>
                                        )}
                                    </Box>
                                </Box>

                                {/* FIXED FOOTER for Actions */}
                                <Box sx={{ p: 2, borderTop: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', zIndex: 10 }}>
                                    {error && <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>{error}</Alert>}

                                    {tab === 0 ? (
                                        <Button
                                            variant="contained"
                                            onClick={handleStandardExtract}
                                            disabled={loading || !file}
                                            fullWidth
                                            size="large"
                                            disableElevation
                                            startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <TextIcon />}
                                            sx={{ py: 1.5, borderRadius: 2, fontWeight: 700 }}
                                        >
                                            {loading ? 'Extracting Data...' : 'Run Extraction'}
                                        </Button>
                                    ) : (
                                        <Button
                                            variant="contained"
                                            onClick={handleSmartExtract}
                                            disabled={loading || !file}
                                            fullWidth
                                            size="large"
                                            disableElevation
                                            startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <MagicIcon />}
                                            sx={{
                                                py: 1.5,
                                                borderRadius: 2,
                                                fontWeight: 700,
                                                background: 'linear-gradient(45deg, #7b1fa2, #4a148c)',
                                                '&:hover': { background: 'linear-gradient(45deg, #6a1b9a, #38006b)' }
                                            }}
                                        >
                                            {loading ? 'Analyzing Document...' : 'Run Smart Analysis'}
                                        </Button>
                                    )}
                                </Box>
                            </>
                        )}
                    </Paper>
                </Grid>
            </Grid>
        </Box>
    );
};

export default OcrExtractor;