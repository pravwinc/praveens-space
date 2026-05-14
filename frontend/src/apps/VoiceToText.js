import React, { useState, useEffect, useRef } from 'react';
import {
    Box, Paper, Typography, Button, FormControl, InputLabel, Select, MenuItem,
    IconButton, Tooltip, LinearProgress, Snackbar, Alert, Avatar, Grid, Tabs, Tab, TextField
} from '@mui/material';
import MicIcon from '@mui/icons-material/Mic';
import StopIcon from '@mui/icons-material/Stop';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import RecordVoiceOverIcon from '@mui/icons-material/RecordVoiceOver';
import CheckIcon from '@mui/icons-material/Check';
import TranslateIcon from '@mui/icons-material/Translate';
import GTranslateIcon from '@mui/icons-material/GTranslate';
import CircularProgress from '@mui/material/CircularProgress';

const LANGUAGES = {
    'en-IN': { name: 'English (India)', trans: 'none', speech: 'en-IN', translate: 'en' },
    'ta': { name: 'Tamil', trans: 'ta-t-i0-und', speech: 'ta-IN', translate: 'ta' },
    'hi': { name: 'Hindi', trans: 'hi-t-i0-und', speech: 'hi-IN', translate: 'hi' },
    'te': { name: 'Telugu', trans: 'te-t-i0-und', speech: 'te-IN', translate: 'te' },
    'kn': { name: 'Kannada', trans: 'kn-t-i0-und', speech: 'kn-IN', translate: 'kn' },
    'mr': { name: 'Marathi', trans: 'mr-t-i0-und', speech: 'mr-IN', translate: 'mr' }
};

const VoiceToText = () => {
    const [mode, setMode] = useState('voice'); // 'voice', 'transliterate', 'translate'
    const [isListening, setIsListening] = useState(false);
    const [text, setText] = useState('');
    const [outputText, setOutputText] = useState('');
    const [isTranslating, setIsTranslating] = useState(false);

    const [speechLang, setSpeechLang] = useState('en-IN');
    const [transLang, setTransLang] = useState('ta');
    const [sourceLang, setSourceLang] = useState('en-IN');
    const [targetLang, setTargetLang] = useState('ta');

    const [error, setError] = useState('');
    const [snackbarMessage, setSnackbarMessage] = useState('');
    const [copiedSource, setCopiedSource] = useState(false);
    const [copiedOutput, setCopiedOutput] = useState(false);

    const recognitionRef = useRef(null);
    const isListeningRef = useRef(false);
    const transcriptBaseRef = useRef('');
    const translateTimeoutRef = useRef(null);
    const inputBoxRef = useRef(null);

    useEffect(() => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

        if (!SpeechRecognition) {
            setError('Browser does not support Speech Recognition. Please use Chrome, Edge, or Safari.');
            return;
        }

        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;

        recognition.onstart = () => {
            setIsListening(true);
            isListeningRef.current = true;
            setError('');
        };

        recognition.onresult = (event) => {
            let interim = '';
            let finalAdded = '';

            for (let i = event.resultIndex; i < event.results.length; ++i) {
                if (event.results[i].isFinal) {
                    finalAdded += event.results[i][0].transcript;
                } else {
                    interim += event.results[i][0].transcript;
                }
            }

            if (finalAdded) {
                transcriptBaseRef.current += finalAdded;
            }
            
            const newText = transcriptBaseRef.current + interim;
            setText(newText);

            if (mode === 'translate') {
                triggerTranslation(newText);
            }
        };

        recognition.onerror = (event) => {
            console.error("Speech recognition error", event.error);
            if (event.error === 'not-allowed') {
                setError('Microphone access denied. Please allow microphone permissions.');
                setIsListening(false);
                isListeningRef.current = false;
            }
        };

        recognition.onend = () => {
            if (isListeningRef.current) {
                try { recognition.start(); } catch(e){}
            } else {
                setIsListening(false);
            }
        };

        recognitionRef.current = recognition;

        return () => {
            if (recognitionRef.current) {
                isListeningRef.current = false;
                recognitionRef.current.abort();
            }
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const toggleListening = () => {
        if (isListening) {
            setIsListening(false);
            isListeningRef.current = false;
            recognitionRef.current.stop();
        } else {
            recognitionRef.current.lang = LANGUAGES[speechLang].speech;
            let currentText = text;
            if (currentText.length > 0 && !currentText.endsWith(' ') && !currentText.endsWith('\n')) {
                currentText += ' ';
            }
            transcriptBaseRef.current = currentText;
            setText(currentText);
            
            setIsListening(true);
            isListeningRef.current = true;
            try {
                recognitionRef.current.start();
            } catch (e) {
                console.error(e);
            }
        }
    };

    const handleModeChange = (event, newMode) => {
        if (isListening) {
            setIsListening(false);
            isListeningRef.current = false;
            recognitionRef.current.stop();
        }
        setMode(newMode);
        setText('');
        setOutputText('');
        transcriptBaseRef.current = '';
    };

    const handleTextChange = async (e) => {
        const val = e.target.value;
        setText(val);
        transcriptBaseRef.current = val;

        if (mode === 'translate') {
            triggerTranslation(val);
        } else if (mode === 'transliterate') {
            const itcCode = LANGUAGES[transLang]?.trans;
            if (!itcCode || itcCode === 'none') return;

            const cursorPosition = e.target.selectionStart;
            if (cursorPosition === 0) return;

            const lastChar = val.charAt(cursorPosition - 1);
            if (lastChar === ' ' || lastChar === '\n') {
                const textBeforeCursor = val.substring(0, cursorPosition);
                const textAfterCursor = val.substring(cursorPosition);
                
                const match = textBeforeCursor.match(/([a-zA-Z]+)([\s\n]+)$/);
                if (match) {
                    const englishWord = match[1];
                    const trailingSpace = match[2]; 
                    
                    try {
                        const response = await fetch(`https://inputtools.google.com/request?text=${encodeURIComponent(englishWord)}&itc=${itcCode}&num=1&cp=0&cs=1&ie=utf-8&oe=utf-8&app=demopage`);
                        const data = await response.json();
                        
                        if (data[0] === 'SUCCESS') {
                            const translatedWord = data[1][0][1][0]; 
                            const newTextBeforeCursor = textBeforeCursor.replace(/([a-zA-Z]+)([\s\n]+)$/, translatedWord + trailingSpace);
                            
                            const newText = newTextBeforeCursor + textAfterCursor;
                            setText(newText);
                            transcriptBaseRef.current = newText;
                            
                            setTimeout(() => {
                                if (inputBoxRef.current) {
                                    inputBoxRef.current.selectionStart = inputBoxRef.current.selectionEnd = newTextBeforeCursor.length;
                                }
                            }, 0);
                        }
                    } catch (error) {
                        console.error("Transliteration failed:", error);
                    }
                }
            }
        }
    };

    const triggerTranslation = (currentText) => {
        clearTimeout(translateTimeoutRef.current);
        
        if (!currentText.trim()) {
            setOutputText('');
            return;
        }

        translateTimeoutRef.current = setTimeout(async () => {
            const sl = LANGUAGES[sourceLang].translate;
            const tl = LANGUAGES[targetLang].translate;
            
            if (sl === tl) {
                setOutputText(currentText);
                return;
            }

            setIsTranslating(true);
            try {
                const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sl}&tl=${tl}&dt=t&q=${encodeURIComponent(currentText)}`;
                const res = await fetch(url);
                const data = await res.json();
                
                const translatedText = data[0].map(item => item[0]).join('');
                setOutputText(translatedText);
            } catch (error) {
                console.error("Translation failed:", error);
                setOutputText('Translation failed. Please try again.');
            } finally {
                setIsTranslating(false);
            }
        }, 600);
    };

    useEffect(() => {
        if (mode === 'translate') triggerTranslation(text);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sourceLang, targetLang]);

    const handleCopy = (content, type) => {
        if (!content) return;
        navigator.clipboard.writeText(content);
        setSnackbarMessage('Copied to clipboard');
        if (type === 'source') setCopiedSource(true);
        if (type === 'output') setCopiedOutput(true);
        setTimeout(() => {
            if (type === 'source') setCopiedSource(false);
            if (type === 'output') setCopiedOutput(false);
        }, 2000);
    };

    const handleClear = () => {
        setText('');
        setOutputText('');
        transcriptBaseRef.current = '';
        if (inputBoxRef.current) {
            inputBoxRef.current.focus();
        }
    };

    return (
        <Box sx={{ maxWidth: 1200, mx: 'auto', p: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
                <Avatar sx={{ bgcolor: 'primary.main', width: 48, height: 48 }}>
                    <RecordVoiceOverIcon />
                </Avatar>
                <Box>
                    <Typography variant="h5" fontWeight="bold">Omniglot Studio</Typography>
                    <Typography variant="body2" color="text.secondary">Dictate, Transliterate, and Translate</Typography>
                </Box>
            </Box>

            {error && <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>{error}</Alert>}

            {!window.isSecureContext && (
                <Alert severity="warning" sx={{ mb: 3 }}>
                    Microphone access requires a Secure Context (HTTPS or localhost).
                </Alert>
            )}

            <Paper elevation={3} sx={{ borderRadius: 3, overflow: 'hidden' }}>
                <Box sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'background.default' }}>
                    <Tabs value={mode} onChange={handleModeChange} variant="fullWidth">
                        <Tab icon={<MicIcon />} iconPosition="start" label="Voice to Text" value="voice" />
                        <Tab icon={<GTranslateIcon />} iconPosition="start" label="Transliteration" value="transliterate" />
                        <Tab icon={<TranslateIcon />} iconPosition="start" label="Translation" value="translate" />
                    </Tabs>
                </Box>

                <Box sx={{ p: 2, bgcolor: 'background.paper', display: 'flex', gap: 2, alignItems: 'center', borderBottom: '1px solid', borderColor: 'divider', flexWrap: 'wrap' }}>
                    {mode === 'voice' && (
                        <>
                            <FormControl size="small" sx={{ minWidth: 200 }}>
                                <InputLabel>Spoken Language</InputLabel>
                                <Select
                                    value={speechLang}
                                    label="Spoken Language"
                                    onChange={(e) => setSpeechLang(e.target.value)}
                                    disabled={isListening}
                                >
                                    {Object.entries(LANGUAGES).map(([code, lang]) => (
                                        <MenuItem key={code} value={code}>{lang.name}</MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                            <Button
                                variant="contained"
                                color={isListening ? "error" : "primary"}
                                startIcon={isListening ? <StopIcon /> : <MicIcon />}
                                onClick={toggleListening}
                                disableElevation
                            >
                                {isListening ? "Stop Listening" : "Start Speaking"}
                            </Button>
                        </>
                    )}

                    {mode === 'transliterate' && (
                        <FormControl size="small" sx={{ minWidth: 200 }}>
                            <InputLabel>Target Language</InputLabel>
                            <Select
                                value={transLang}
                                label="Target Language"
                                onChange={(e) => setTransLang(e.target.value)}
                            >
                                {Object.entries(LANGUAGES).map(([code, lang]) => (
                                    <MenuItem key={code} value={code} disabled={lang.trans === 'none'}>{lang.name}</MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                    )}

                    {mode === 'translate' && (
                        <>
                            <FormControl size="small" sx={{ minWidth: 150 }}>
                                <InputLabel>From</InputLabel>
                                <Select
                                    value={sourceLang}
                                    label="From"
                                    onChange={(e) => setSourceLang(e.target.value)}
                                >
                                    {Object.entries(LANGUAGES).map(([code, lang]) => (
                                        <MenuItem key={code} value={code}>{lang.name}</MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                            <FormControl size="small" sx={{ minWidth: 150 }}>
                                <InputLabel>To</InputLabel>
                                <Select
                                    value={targetLang}
                                    label="To"
                                    onChange={(e) => setTargetLang(e.target.value)}
                                >
                                    {Object.entries(LANGUAGES).map(([code, lang]) => (
                                        <MenuItem key={code} value={code}>{lang.name}</MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </>
                    )}
                </Box>

                {isListening && <LinearProgress color="secondary" sx={{ height: 2 }} />}

                <Grid container>
                    <Grid item xs={12} md={mode === 'translate' ? 6 : 12}>
                        <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', height: '100%' }}>
                            <TextField
                                inputRef={inputBoxRef}
                                multiline
                                minRows={12}
                                fullWidth
                                variant="outlined"
                                placeholder={
                                    mode === 'voice' ? "Your speech will appear here. You can also type to edit." :
                                    mode === 'transliterate' ? "Start typing phonetically in English here..." :
                                    "Type or paste text to translate..."
                                }
                                value={text}
                                onChange={handleTextChange}
                                sx={{ flexGrow: 1, '& .MuiOutlinedInput-root': { height: '100%', alignItems: 'flex-start' } }}
                                InputProps={{
                                    style: { fontSize: '1.2rem', lineHeight: 1.6 }
                                }}
                            />
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1, alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                                <Typography variant="caption" color="text.secondary" sx={{ flex: 1, minWidth: '200px' }}>
                                    {mode === 'voice' && "Tip: Select English (India) to better recognize Indian accents."}
                                    {mode === 'transliterate' && "Tip: Press Space or Enter to convert English to native script."}
                                    {mode === 'translate' && "Tip: Translation happens automatically as you edit."}
                                </Typography>
                                <Box sx={{ display: 'flex', gap: 1 }}>
                                    <Button size="small" startIcon={copiedSource ? <CheckIcon color="success" /> : <ContentCopyIcon />} onClick={() => handleCopy(text, 'source')} disabled={!text}>
                                        {copiedSource ? 'Copied' : 'Copy'}
                                    </Button>
                                    <Button size="small" startIcon={<DeleteOutlineIcon />} onClick={handleClear} color="error" disabled={!text}>
                                        Clear
                                    </Button>
                                </Box>
                            </Box>
                        </Box>
                    </Grid>

                    {mode === 'translate' && (
                        <Grid item xs={12} md={6} sx={{ borderLeft: { md: '1px solid #e0e0e0' }, borderTop: { xs: '1px solid #e0e0e0', md: 'none' } }}>
                            <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', height: '100%', position: 'relative' }}>
                                {isTranslating && <CircularProgress size={24} sx={{ position: 'absolute', top: 32, right: 32, zIndex: 1 }} />}
                                <TextField
                                    multiline
                                    minRows={12}
                                    fullWidth
                                    variant="outlined"
                                    placeholder="Translation will appear here..."
                                    value={outputText}
                                    InputProps={{
                                        readOnly: true,
                                        style: { fontSize: '1.2rem', lineHeight: 1.6, backgroundColor: '#f9fafb' }
                                    }}
                                    sx={{ flexGrow: 1, '& .MuiOutlinedInput-root': { height: '100%', alignItems: 'flex-start' } }}
                                />
                                <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1 }}>
                                    <Button size="small" startIcon={copiedOutput ? <CheckIcon color="success" /> : <ContentCopyIcon />} onClick={() => handleCopy(outputText, 'output')} disabled={!outputText}>
                                        {copiedOutput ? 'Copied' : 'Copy Output'}
                                    </Button>
                                </Box>
                            </Box>
                        </Grid>
                    )}
                </Grid>
            </Paper>
            <Snackbar open={!!snackbarMessage} autoHideDuration={2000} onClose={() => setSnackbarMessage('')} message={snackbarMessage} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }} />
        </Box>
    );
};

export default VoiceToText;
