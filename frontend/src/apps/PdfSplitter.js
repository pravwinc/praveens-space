
import React, { useState } from 'react';
import {
    Box,
    Typography,
    Paper,
    Button,
    CircularProgress,
    Alert,
    Stack,
    useTheme,
    Grid,
    TextField
} from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import DownloadIcon from '@mui/icons-material/Download';
import CallSplitIcon from '@mui/icons-material/CallSplit';

const PdfSplitter = () => {
    const theme = useTheme();
    const [file, setFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [pageRange, setPageRange] = useState('');

    const handleFileChange = (event) => {
        const selectedFile = event.target.files[0];
        setError('');
        setSuccess('');

        if (selectedFile) {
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
        }
    };

    const handleSplit = async () => {
        if (!file) return;

        setLoading(true);
        setError('');
        setSuccess('');

        const formData = new FormData();
        formData.append('file', file);
        if (pageRange.trim()) {
            formData.append('pages', pageRange.trim());
        }

        try {
            const response = await fetch('/api/pdf/split', {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.detail || 'Failed to split PDF');
            }

            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `split_${file.name.replace('.pdf', '')}.zip`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            a.remove();

            setSuccess('PDF split successfully! Download started.');
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Box sx={{ maxWidth: 1400, mx: 'auto', p: 2 }}>
            {/* Header Removed */}
            <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
                Securely split your PDF into custom page ranges or individual pages. No files are stored on our servers.
            </Typography>

            <Grid container spacing={3}>
                {/* Left Column - Options & Controls */}
                <Grid item xs={12} md={5}>
                    <Stack spacing={3}>
                        {/* File Upload */}
                        <Paper
                            elevation={0}
                            sx={{
                                p: 4,
                                border: `2px dashed ${theme.palette.divider}`,
                                borderRadius: 4,
                                textAlign: 'center',
                                bgcolor: theme.palette.background.default,
                                cursor: 'pointer',
                                transition: 'all 0.2s',
                                '&:hover': {
                                    borderColor: theme.palette.primary.main,
                                    bgcolor: theme.palette.action.hover
                                }
                            }}
                            onClick={() => document.getElementById('pdf-upload').click()}
                        >
                            <input
                                accept="application/pdf"
                                style={{ display: 'none' }}
                                id="pdf-upload"
                                type="file"
                                onChange={handleFileChange}
                            />

                            {file ? (
                                <Stack alignItems="center" spacing={2}>
                                    <PictureAsPdfIcon sx={{ fontSize: 64, color: 'primary.main' }} />
                                    <Typography variant="h6">{file.name}</Typography>
                                    <Typography variant="body2" color="text.secondary">
                                        {(file.size / 1024 / 1024).toFixed(2)} MB
                                    </Typography>
                                    <Button color="error" size="small" onClick={(e) => {
                                        e.stopPropagation();
                                        setFile(null);
                                        setPreviewUrl(null);
                                    }}>
                                        Remove
                                    </Button>
                                </Stack>
                            ) : (
                                <Stack alignItems="center" spacing={2}>
                                    <CloudUploadIcon sx={{ fontSize: 64, color: 'text.secondary', opacity: 0.5 }} />
                                    <Typography variant="h6">Click or Drag PDF here</Typography>
                                    <Typography variant="body2" color="text.secondary">
                                        Limit 10MB
                                    </Typography>
                                </Stack>
                            )}
                        </Paper>

                        {/* Page Range Input */}
                        {file && (
                            <Paper elevation={0} sx={{ p: 3, bgcolor: theme.palette.background.paper, borderRadius: 2 }}>
                                <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                                    Splitting Options
                                </Typography>

                                <TextField
                                    fullWidth
                                    label="Custom Page Range (Optional)"
                                    placeholder="e.g., 3-5,7,8-9"
                                    value={pageRange}
                                    onChange={(e) => setPageRange(e.target.value)}
                                    helperText={
                                        <Box component="span">
                                            <strong>Format:</strong>
                                            <br />
                                            • Single pages: <code>7</code> → 1 document with page 7
                                            <br />
                                            • Ranges: <code>3-5</code> → 1 document with pages 3-5
                                            <br />
                                            • Multiple groups: <code>3-5,7,8-9</code> → 3 documents
                                            <br />
                                            • Leave empty to split all pages individually
                                        </Box>
                                    }
                                    sx={{ mb: 2 }}
                                />

                                <Button
                                    variant="contained"
                                    size="large"
                                    fullWidth
                                    startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <CallSplitIcon />}
                                    onClick={handleSplit}
                                    disabled={loading || !file}
                                >
                                    {loading ? 'Processing...' : 'Split & Download ZIP'}
                                </Button>
                            </Paper>
                        )}

                        {/* Alerts */}
                        {error && <Alert severity="error">{error}</Alert>}
                        {success && <Alert severity="success">{success}</Alert>}
                    </Stack>
                </Grid>

                {/* Right Column - PDF Preview */}
                <Grid item xs={12} md={7}>
                    {file && previewUrl ? (
                        <Box>
                            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                                PDF Preview
                            </Typography>
                            <Box sx={{
                                height: 700,
                                bgcolor: 'grey.100',
                                borderRadius: 2,
                                overflow: 'hidden',
                                border: `1px solid ${theme.palette.divider}`
                            }}>
                                <object
                                    data={previewUrl}
                                    type="application/pdf"
                                    width="100%"
                                    height="100%"
                                >
                                    <Typography sx={{ p: 4, textAlign: 'center' }}>
                                        Preview not available for this browser.
                                    </Typography>
                                </object>
                            </Box>
                        </Box>
                    ) : (
                        <Paper
                            elevation={0}
                            sx={{
                                height: 700,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                bgcolor: theme.palette.background.default,
                                borderRadius: 2,
                                border: `1px solid ${theme.palette.divider}`
                            }}
                        >
                            <Stack alignItems="center" spacing={2}>
                                <PictureAsPdfIcon sx={{ fontSize: 80, color: 'text.disabled' }} />
                                <Typography variant="h6" color="text.secondary">
                                    Upload a PDF to see preview
                                </Typography>
                            </Stack>
                        </Paper>
                    )}
                </Grid>
            </Grid>
        </Box>
    );
};

export default PdfSplitter;
