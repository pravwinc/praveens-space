import React, { useState } from 'react';
import {
    Box,
    TextField,
    Button,
    Typography,
    Paper,
    Alert,
    CircularProgress,
    List,
    ListItem,
    ListItemText,
    Divider,
    useTheme
} from '@mui/material';
import LinkOffIcon from '@mui/icons-material/LinkOff';

const UrlUnshortener = () => {
    const theme = useTheme();
    const [url, setUrl] = useState('');
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleUnshorten = async () => {
        if (!url) {
            setError('Please enter a URL');
            return;
        }

        setLoading(true);
        setError('');
        setResult(null);

        // Normalize URL
        let targetUrl = url;
        if (!targetUrl.startsWith('http://') && !targetUrl.startsWith('https://')) {
            targetUrl = 'https://' + targetUrl;
        }

        try {
            const response = await fetch('/api/unshorten-url', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ url: targetUrl }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || 'Failed to unshorten URL');
            }

            setResult(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Box sx={{ maxWidth: 800, mx: 'auto', mt: 4 }}>
            <Paper elevation={3} sx={{ p: 4 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                    <LinkOffIcon sx={{ fontSize: 40, mr: 2, color: 'primary.main' }} />
                    {/* Header Removed */}
                </Box>

                <Typography variant="body1" sx={{ mb: 3, color: 'text.secondary' }}>
                    Reveal the true destination of shortened links before you click them. Prevent spam and stay safe.
                </Typography>

                <Box sx={{ display: 'flex', gap: 2, mb: 4 }}>
                    <TextField
                        fullWidth
                        label="Enter Shortened URL"
                        variant="outlined"
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                        placeholder="e.g., bit.ly/example"
                        disabled={loading}
                        onKeyPress={(e) => e.key === 'Enter' && handleUnshorten()}
                    />
                    <Button
                        variant="contained"
                        size="large"
                        onClick={handleUnshorten}
                        disabled={loading}
                        sx={{ minWidth: 120 }}
                    >
                        {loading ? <CircularProgress size={24} /> : 'Unshorten'}
                    </Button>
                </Box>

                {error && (
                    <Alert severity="error" sx={{ mb: 3 }}>
                        {error}
                    </Alert>
                )}

                {result && (
                    <Box sx={{ animation: 'fadeIn 0.5s ease-out', '@keyframes fadeIn': { from: { opacity: 0 }, to: { opacity: 1 } } }}>
                        <Alert severity="success" sx={{ mb: 3 }}>
                            Successfully analyzed URL!
                        </Alert>

                        <Paper variant="outlined" sx={{ p: 3, mb: 3, backgroundColor: theme.palette.mode === 'dark' ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0.02)' }}>
                            <Typography variant="subtitle2" gutterBottom color="text.secondary">
                                FINAL DESTINATION
                            </Typography>
                            <Typography variant="h6" sx={{ wordBreak: 'break-all', color: 'primary.main', mb: 2 }}>
                                <a href={result.final_url} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'none', borderBottom: '1px border-style' }}>
                                    {result.final_url}
                                </a>
                            </Typography>

                            <Box sx={{ display: 'flex', gap: 4 }}>
                                <Box>
                                    <Typography variant="caption" display="block" color="text.secondary">
                                        STATUS CODE
                                    </Typography>
                                    <Typography variant="body1">
                                        {result.status_code}
                                    </Typography>
                                </Box>
                                <Box>
                                    <Typography variant="caption" display="block" color="text.secondary">
                                        REDIRECTS
                                    </Typography>
                                    <Typography variant="body1">
                                        {result.history.length}
                                    </Typography>
                                </Box>
                            </Box>
                        </Paper>

                        {result.history.length > 0 && (
                            <Box>
                                <Typography variant="subtitle2" gutterBottom sx={{ mt: 2 }}>
                                    Redirect Chain
                                </Typography>
                                <List dense>
                                    {result.history.map((step, index) => (
                                        <React.Fragment key={index}>
                                            <ListItem>
                                                <ListItemText
                                                    primary={step}
                                                    secondary={`Redirect #${index + 1}`}
                                                    primaryTypographyProps={{ style: { wordBreak: 'break-all' } }}
                                                />
                                            </ListItem>
                                            <Divider component="li" />
                                        </React.Fragment>
                                    ))}
                                    <ListItem>
                                        <ListItemText
                                            primary={result.final_url}
                                            secondary="Final Destination"
                                            primaryTypographyProps={{ style: { wordBreak: 'break-all', fontWeight: 'bold' } }}
                                        />
                                    </ListItem>
                                </List>
                            </Box>
                        )}
                    </Box>
                )}
            </Paper>
        </Box>
    );
};

export default UrlUnshortener;
