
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
    IconButton,
    List,
    ListItem,
    ListItemText,
    ListItemIcon,
    Grid,
    ListItemButton
} from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import MergeTypeIcon from '@mui/icons-material/MergeType';
import DeleteIcon from '@mui/icons-material/Delete';
import DragIndicatorIcon from '@mui/icons-material/DragIndicator';
import { Description as FileIcon, Visibility as ViewIcon, ZoomIn, ZoomOut, RestartAlt } from '@mui/icons-material';
import { Tooltip } from '@mui/material';

const PdfMerger = () => {
    const theme = useTheme();
    const [files, setFiles] = useState([]);
    const [selectedFileIndex, setSelectedFileIndex] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [dragActive, setDragActive] = useState(false);
    const [zoom, setZoom] = useState(1);

    const processFiles = (newFiles) => {
        setError('');
        setSuccess('');

        const validFiles = Array.from(newFiles).filter(file => {
            // Accept PDFs, Images, Word, Excel
            return file.type === 'application/pdf' ||
                file.type.startsWith('image/') ||
                file.name.endsWith('.docx') ||
                file.name.endsWith('.doc') ||
                file.name.endsWith('.xlsx') ||
                file.name.endsWith('.xls');
        });

        if (validFiles.length < newFiles.length) {
            setError('Some files were skipped. Supported: PDF, Images, Word, Excel.');
        }

        setFiles(prev => [...prev, ...validFiles]);

        // Select the first new file for preview if none selected
        if (selectedFileIndex === null && validFiles.length > 0) {
            handleSelectFile(files.length); // Index of first new file
        }
    };

    const handleSelectFile = (index) => {
        if (index >= 0 && index < files.length) {
            setSelectedFileIndex(index);
            // Create object URL for preview
            // Note: For non-image/pdf files (like docx), we can't easily preview client-side without conversion.
            // We'll show a placeholder for those.
            const file = files[index];
            if (file.type === 'application/pdf' || file.type.startsWith('image/')) {
                setPreviewUrl(URL.createObjectURL(file));
            } else {
                setPreviewUrl(null); // Placeholder
            }
        }
    };

    // Clean up object URLs
    React.useEffect(() => {
        return () => {
            if (previewUrl) URL.revokeObjectURL(previewUrl);
        };
    }, [previewUrl]);

    const handleFileChange = (event) => {
        if (event.target.files) processFiles(event.target.files);
    };

    const handleDrag = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
        else if (e.type === 'dragleave') setDragActive(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        if (e.dataTransfer.files) processFiles(e.dataTransfer.files);
    };

    const removeFile = (index) => {
        const newFiles = files.filter((_, i) => i !== index);
        setFiles(newFiles);
        if (selectedFileIndex === index) {
            setSelectedFileIndex(null);
            setPreviewUrl(null);
        } else if (selectedFileIndex > index) {
            setSelectedFileIndex(selectedFileIndex - 1);
        }
    };

    const handleMerge = async () => {
        if (files.length < 2) {
            setError('Please select at least 2 files to merge.');
            return;
        }

        setLoading(true);
        setError('');
        setSuccess('');

        const formData = new FormData();
        files.forEach(file => {
            formData.append('files', file);
        });

        try {
            const response = await fetch('/api/pdf/merge', {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.detail || 'Failed to merge PDFs');
            }

            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'merged_document.pdf';
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            a.remove();

            setSuccess('Files merged successfully!');
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Box sx={{ height: { xs: 'auto', md: 'calc(100vh - 100px)' }, minHeight: 'calc(100vh - 100px)', display: 'flex', flexDirection: 'column', p: 2 }}>
            <Box sx={{ mb: 2 }}>
                {/* Header Removed */}
                <Typography variant="body2" color="text.secondary">
                    Combine PDF, Images, Word, and Excel files into a single PDF.
                </Typography>
            </Box>

            <Grid container spacing={2} sx={{ flexGrow: 1, height: { xs: 'auto', md: 'calc(100% - 70px)' } }}>

                {/* LEFT PANE: PREVIEW (Conditionally Rendered) */}
                {files.length > 0 && (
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
                                    {selectedFileIndex !== null ? `Preview: ${files[selectedFileIndex].name}` : "Select a file to preview"}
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
                                {selectedFileIndex !== null && files[selectedFileIndex] ? (
                                    previewUrl ? (
                                        files[selectedFileIndex].type === 'application/pdf' ? (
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
                                            <Box sx={{
                                                transform: `scale(${zoom})`,
                                                transformOrigin: 'top center',
                                                transition: 'transform 0.2s',
                                                m: 2
                                            }}>
                                                <img
                                                    src={previewUrl}
                                                    alt="Preview"
                                                    style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', boxShadow: '0 4px 12px rgba(0,0,0,0.3)', display: 'block' }}
                                                />
                                            </Box>
                                        )
                                    ) : (
                                        <Box sx={{ color: 'white', textAlign: 'center', mt: 10 }}>
                                            <FileIcon sx={{ fontSize: 64, mb: 1, opacity: 0.5 }} />
                                            <Typography sx={{ opacity: 0.9 }}>Preview not available for this file type.</Typography>
                                            <Typography variant="caption" sx={{ opacity: 0.7 }}>Word/Excel files will be converted during merge.</Typography>
                                        </Box>
                                    )
                                ) : (
                                    <Box sx={{ color: 'rgba(255,255,255,0.3)', textAlign: 'center', mt: 10 }}>
                                        <ViewIcon sx={{ fontSize: 64, mb: 1 }} />
                                        <Typography>Select a file from the list to preview</Typography>
                                    </Box>
                                )}
                            </Box>
                        </Paper>
                    </Grid>
                )}

                {/* RIGHT PANE: FILE LIST & CONTROLS */}
                <Grid item xs={12} md={files.length > 0 ? 6 : 12} sx={{ height: { xs: 'auto', md: '100%' }, minHeight: { xs: '60vh', md: 'auto' } }}>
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
                        {/* Drop Zone */}
                        <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
                            <Box
                                onDragEnter={handleDrag}
                                onDragLeave={handleDrag}
                                onDragOver={handleDrag}
                                onDrop={handleDrop}
                                onClick={() => document.getElementById('merge-upload').click()}
                                sx={{
                                    p: 3,
                                    border: `2px dashed ${dragActive ? theme.palette.primary.main : theme.palette.divider}`,
                                    borderRadius: 2,
                                    textAlign: 'center',
                                    bgcolor: dragActive ? 'action.hover' : 'background.default',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s',
                                    // Make drop zone larger if no files
                                    minHeight: files.length > 0 ? 'auto' : 300,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'center',
                                    alignItems: 'center'
                                }}
                            >
                                <input
                                    accept="application/pdf,image/*,.docx,.doc,.xlsx,.xls"
                                    style={{ display: 'none' }}
                                    id="merge-upload"
                                    type="file"
                                    multiple
                                    onChange={handleFileChange}
                                />
                                <Stack alignItems="center" spacing={1}>
                                    <CloudUploadIcon color={dragActive ? "primary" : "action"} fontSize="large" sx={{ transform: files.length === 0 ? 'scale(1.5)' : 'scale(1)', transition: 'transform 0.2s' }} />
                                    <Typography variant={files.length === 0 ? "h6" : "body2"} fontWeight="bold">
                                        Click or Drop files here
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">
                                        PDF, JPG, PNG, DOCX, XLSX
                                    </Typography>
                                </Stack>
                            </Box>
                        </Box>

                        {/* File List */}
                        <Box sx={{ flexGrow: 1, overflow: 'auto' }}>
                            {files.length === 0 ? (
                                <Box sx={{ p: 4, textAlign: 'center', opacity: 0.5 }}>
                                    <Typography variant="body2">No files added yet.</Typography>
                                </Box>
                            ) : (
                                <List dense>
                                    {files.map((file, index) => (
                                        <ListItem
                                            key={index}
                                            secondaryAction={
                                                <IconButton edge="end" size="small" onClick={(e) => { e.stopPropagation(); removeFile(index); }}>
                                                    <DeleteIcon fontSize="small" />
                                                </IconButton>
                                            }
                                            disablePadding
                                        >
                                            <ListItemButton
                                                selected={selectedFileIndex === index}
                                                onClick={() => handleSelectFile(index)}
                                            >
                                                <ListItemIcon sx={{ minWidth: 36 }}>
                                                    {file.type === 'application/pdf' ? <PictureAsPdfIcon color="error" /> : <FileIcon color="action" />}
                                                </ListItemIcon>
                                                <ListItemText
                                                    primary={file.name}
                                                    secondary={`${(file.size / 1024).toFixed(1)} KB`}
                                                    primaryTypographyProps={{ noWrap: true, variant: 'body2', fontWeight: selectedFileIndex === index ? 700 : 400 }}
                                                />
                                            </ListItemButton>
                                        </ListItem>
                                    ))}
                                </List>
                            )}
                        </Box>

                        {/* Footer Actions */}
                        <Box sx={{ p: 2, borderTop: '1px solid', borderColor: 'divider', bgcolor: 'background.default' }}>
                            {error && <Alert severity="error" sx={{ mb: 2, fontSize: '0.8rem' }}>{error}</Alert>}
                            {success && <Alert severity="success" sx={{ mb: 2, fontSize: '0.8rem' }}>{success}</Alert>}

                            <Button
                                fullWidth
                                variant="contained"
                                size="large"
                                startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <MergeTypeIcon />}
                                onClick={handleMerge}
                                disabled={loading || files.length < 2}
                            >
                                {loading ? 'Merging...' : `Merge ${files.length} Files`}
                            </Button>
                        </Box>
                    </Paper>
                </Grid>
            </Grid>
        </Box>
    );
};

export default PdfMerger;
