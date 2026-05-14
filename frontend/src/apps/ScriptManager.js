import React, { useState, useEffect } from 'react';
import { 
  Box, Typography, Paper, Grid, TextField, Button, 
  List, ListItem, ListItemText, ListItemSecondaryAction, IconButton,
  MenuItem, Select, FormControl, InputLabel, Divider, CircularProgress, Chip,
  Snackbar, Alert, InputAdornment, Tooltip
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import SaveIcon from '@mui/icons-material/Save';
import AddIcon from '@mui/icons-material/Add';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import AutorenewIcon from '@mui/icons-material/Autorenew';
import CheckIcon from '@mui/icons-material/Check';

const ScriptManager = () => {
  const [scripts, setScripts] = useState([]);
  const [selectedScript, setSelectedScript] = useState(null);
  const [loading, setLoading] = useState(false);
  const [executing, setExecuting] = useState(false);
  const [output, setOutput] = useState('');
  
  // Form State
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [language, setLanguage] = useState('python');
  const [code, setCode] = useState('');
  const [routePath, setRoutePath] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [testPayload, setTestPayload] = useState('{\n  "test_param": "hello"\n}');
  
  const [toast, setToast] = useState({ open: false, message: '', severity: 'info' });
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [saved, setSaved] = useState(false);

  const fetchScripts = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/scripts');
      const data = await res.json();
      setScripts(data.scripts || []);
    } catch (e) {
      console.error(e);
      showToast('Failed to load scripts', 'error');
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchScripts();
  }, []);

  const selectScript = (script) => {
    setSelectedScript(script);
    setName(script.name);
    setDescription(script.description || '');
    setLanguage(script.language);
    setCode(script.code);
    setRoutePath(script.route_path);
    setApiKey(script.api_key || '');
    setShowApiKey(false);
    setTestPayload('{\n  "test_param": "hello"\n}');
    setOutput('');
  };

  const handleNew = () => {
    setSelectedScript(null);
    setName('');
    setDescription('');
    setLanguage('python');
    setCode('# Write your script here\n');
    setRoutePath('');
    setApiKey('');
    setShowApiKey(false);
    setTestPayload('{\n  "test_param": "hello"\n}');
    setOutput('');
  };

  const showToast = (message, severity) => {
    setToast({ open: true, message, severity });
  };

  const generateApiKey = () => {
    // Generate a secure 32-character random hex string
    const array = new Uint8Array(16);
    crypto.getRandomValues(array);
    const key = Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
    setApiKey(key);
    setShowApiKey(true);
    showToast('Secure API Key generated', 'success');
  };

  const handleSave = async () => {
    if (!name || !routePath || !code) {
      showToast('Name, Route Path, and Code are required', 'warning');
      return;
    }

    const payload = {
      name, description, language, code, route_path: routePath, api_key: apiKey
    };

    try {
      const url = selectedScript ? `/api/scripts/${selectedScript.id}` : '/api/scripts';
      const method = selectedScript ? 'PUT' : 'POST';
      
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        showToast(data.detail || 'Failed to save', 'error');
        return;
      }
      
      showToast('Saved successfully', 'success');
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      
      fetchScripts();
      if (!selectedScript) {
        handleNew();
      }
    } catch (e) {
      console.error(e);
      showToast('Error saving script', 'error');
    }
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm("Are you sure you want to delete this script?")) return;
    try {
      const res = await fetch(`/api/scripts/${id}`, { method: 'DELETE' });
      if (res.ok) {
        showToast('Script deleted', 'success');
        if (selectedScript && selectedScript.id === id) {
          handleNew();
        }
        fetchScripts();
      }
    } catch (e) {
      showToast('Error deleting script', 'error');
    }
  };

  const handleRun = async () => {
    if (!routePath) return;
    setExecuting(true);
    setOutput('Executing...');

    let requestBody = undefined;
    if (testPayload && testPayload.trim() !== '') {
      try {
        // Validate JSON
        requestBody = JSON.stringify(JSON.parse(testPayload));
      } catch (e) {
        setOutput(`Invalid Test Payload JSON: ${e.message}`);
        setExecuting(false);
        return;
      }
    }

    try {
      const headers = {
        ...(requestBody ? { 'Content-Type': 'application/json' } : {})
      };
      if (apiKey) {
        headers['X-API-Key'] = apiKey;
      }
      
      const res = await fetch(`/api/scripts/run/${routePath}`, { 
        method: 'POST',
        headers: headers,
        body: requestBody
      });
      const data = await res.json();
      if (!res.ok) {
        setOutput(`Error ${res.status}: ${data.detail || data.error || 'Request failed'}`);
      } else if (data.error) {
        setOutput(`Error: ${data.error}`);
      } else {
        const stdoutStr = typeof data.stdout === 'object' ? JSON.stringify(data.stdout, null, 2) : data.stdout;
        setOutput(`--- STDOUT ---\n${stdoutStr}\n\n--- STDERR ---\n${data.stderr || 'None'}\n\nExit Code: ${data.returncode}`);
      }
    } catch (e) {
      setOutput(`Failed to execute: ${e.message}`);
    }
    setExecuting(false);
  };
  
  const copyApiUrl = () => {
    const url = `${window.location.origin}/api/scripts/run/${routePath}`;
    navigator.clipboard.writeText(url);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
    showToast('API URL Copied to clipboard', 'success');
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const fileName = file.name;
    const nameWithoutExt = fileName.substring(0, fileName.lastIndexOf('.')) || fileName;
    const ext = fileName.substring(fileName.lastIndexOf('.') + 1).toLowerCase();

    let detectedLang = 'python';
    if (ext === 'ps1') detectedLang = 'powershell';
    else if (ext === 'js') detectedLang = 'javascript';
    else if (ext === 'ts') detectedLang = 'typescript';
    else if (ext === 'vbs') detectedLang = 'vbs';

    const reader = new FileReader();
    reader.onload = (event) => {
      setCode(event.target.result);
      setName(nameWithoutExt);
      setLanguage(detectedLang);
      if (!routePath) {
        setRoutePath(nameWithoutExt.replace(/[^a-z0-9]/gi, '-').toLowerCase());
      }
      showToast(`Loaded ${fileName} as ${detectedLang}`, 'success');
    };
    reader.onerror = () => showToast('Failed to read file', 'error');
    reader.readAsText(file);
    e.target.value = null; // reset
  };

  return (
    <Box>
      <Grid container spacing={3}>
        <Grid item xs={12} md={4} lg={3}>
          <Paper sx={{ p: 2, height: 'calc(100vh - 200px)', display: 'flex', flexDirection: 'column' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6">My Scripts</Typography>
              <IconButton color="primary" onClick={handleNew} size="small">
                <AddIcon />
              </IconButton>
            </Box>
            <Divider />
            <Box sx={{ flexGrow: 1, overflow: 'auto', mt: 1 }}>
              {loading ? <CircularProgress size={24} sx={{ mt: 2, mx: 'auto', display: 'block' }} /> : (
                <List>
                  {scripts.length === 0 && <Typography variant="body2" color="text.secondary" align="center" sx={{ mt: 2 }}>No scripts found.</Typography>}
                  {scripts.map(script => (
                    <ListItem 
                      button 
                      key={script.id} 
                      selected={selectedScript?.id === script.id}
                      onClick={() => selectScript(script)}
                      sx={{ borderRadius: 1, mb: 0.5 }}
                    >
                      <ListItemText 
                        primary={script.name} 
                        secondary={
                          <React.Fragment>
                            <Chip size="small" label={script.language} sx={{ height: 16, fontSize: '0.65rem', mt: 0.5 }} />
                          </React.Fragment>
                        } 
                      />
                      <ListItemSecondaryAction>
                        <IconButton edge="end" size="small" color="error" onClick={(e) => handleDelete(script.id, e)}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </ListItemSecondaryAction>
                    </ListItem>
                  ))}
                </List>
              )}
            </Box>
          </Paper>
        </Grid>
        
        <Grid item xs={12} md={8} lg={9}>
          <Paper sx={{ p: 3, height: 'calc(100vh - 200px)', display: 'flex', flexDirection: 'column', overflow: 'auto' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6">{selectedScript ? `Edit: ${selectedScript.name}` : 'New Script'}</Typography>
              <Box>
                <input
                  accept=".py,.ps1,.js,.ts,.vbs,.txt"
                  style={{ display: 'none' }}
                  id="raised-button-file"
                  type="file"
                  onChange={handleFileUpload}
                />
                <label htmlFor="raised-button-file">
                  <Button variant="outlined" component="span" sx={{ mr: 1 }} size="small">
                    Upload File
                  </Button>
                </label>
                <Button 
                  variant="outlined" 
                  color="primary" 
                  startIcon={saved ? <CheckIcon color="success" /> : <SaveIcon />} 
                  onClick={handleSave}
                  sx={{ mr: 1 }}
                >
                  {saved ? 'Saved' : 'Save'}
                </Button>
                <Button 
                  variant="contained" 
                  color="success" 
                  startIcon={executing ? <CircularProgress size={20} color="inherit" /> : <PlayArrowIcon />} 
                  onClick={handleRun}
                  disabled={!routePath || executing}
                >
                  Run
                </Button>
              </Box>
            </Box>
            
            <Grid container spacing={2} sx={{ mb: 2 }}>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth label="Script Name" value={name} onChange={e => setName(e.target.value)} size="small" />
              </Grid>
              <Grid item xs={12} sm={3}>
                <FormControl fullWidth size="small">
                  <InputLabel>Language</InputLabel>
                  <Select value={language} label="Language" onChange={e => setLanguage(e.target.value)}>
                    <MenuItem value="python">Python</MenuItem>
                    <MenuItem value="powershell">PowerShell</MenuItem>
                    <MenuItem value="javascript">JavaScript</MenuItem>
                    <MenuItem value="typescript">TypeScript</MenuItem>
                    <MenuItem value="vbs">VBScript</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={3}>
                <TextField fullWidth label="Route Path (API URL)" value={routePath} onChange={e => setRoutePath(e.target.value)} size="small" placeholder="e.g. daily-report" />
              </Grid>
              <Grid item xs={12} sm={3}>
                <TextField 
                  fullWidth 
                  label="API Key (Optional)" 
                  value={apiKey} 
                  onChange={e => setApiKey(e.target.value)} 
                  size="small" 
                  placeholder="Secure Endpoint"
                  type={showApiKey ? 'text' : 'password'}
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <Tooltip title="Generate Random Key">
                          <IconButton size="small" onClick={generateApiKey} edge="end" sx={{ mr: 0.1 }}>
                            <AutorenewIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title={showApiKey ? "Hide Key" : "Show Key"}>
                          <IconButton size="small" onClick={() => setShowApiKey(!showApiKey)} edge="end">
                            {showApiKey ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                          </IconButton>
                        </Tooltip>
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth label="Description (Optional)" value={description} onChange={e => setDescription(e.target.value)} size="small" />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField 
                  fullWidth 
                  label="Test Payload (JSON Body)" 
                  value={testPayload} 
                  onChange={e => setTestPayload(e.target.value)} 
                  size="small" 
                  placeholder='{"key": "value"}'
                />
              </Grid>
            </Grid>

            {routePath && (
              <Box sx={{ display: 'flex', alignItems: 'center', bgcolor: 'action.hover', p: 1, borderRadius: 1, mb: 2 }}>
                <Typography variant="body2" sx={{ fontFamily: 'monospace', flexGrow: 1 }}>
                  API Endpoint: POST /api/scripts/run/<b>{routePath}</b>
                </Typography>
                <IconButton size="small" onClick={copyApiUrl} title="Copy full URL">
                  {copiedUrl ? <CheckIcon color="success" fontSize="small" /> : <ContentCopyIcon fontSize="small" />}
                </IconButton>
              </Box>
            )}

            <Typography variant="subtitle2" gutterBottom>Code</Typography>
            <Box sx={{ position: 'relative', flexGrow: 1, mb: 2, display: 'flex' }}>
              <TextField
                fullWidth
                multiline
                rows={14}
                value={code}
                onChange={e => setCode(e.target.value)}
                variant="outlined"
                InputProps={{
                  sx: { 
                    fontFamily: '"Fira Code", "Courier New", Consolas, monospace',
                    fontSize: '0.9rem',
                    bgcolor: '#1e1e1e', // VSCode dark theme bgcolor
                    color: '#d4d4d4',   // VSCode dark theme text
                    lineHeight: 1.5,
                    p: 2,
                  }
                }}
                sx={{ 
                  flexGrow: 1,
                  '& .MuiOutlinedInput-root': {
                    '& fieldset': { borderColor: '#333' },
                    '&:hover fieldset': { borderColor: '#555' },
                    '&.Mui-focused fieldset': { borderColor: '#007acc' } // Modern focus color
                  }
                }}
              />
            </Box>

            <Typography variant="subtitle2" gutterBottom>Console Output</Typography>
            <Paper 
              variant="outlined" 
              sx={{ 
                p: 2, 
                bgcolor: '#0a192f', 
                color: '#64ffda', 
                fontFamily: '"Fira Code", "Courier New", monospace',
                fontSize: '0.85rem',
                minHeight: '120px',
                whiteSpace: 'pre-wrap',
                overflow: 'auto'
              }}
            >
              {output || 'Output will appear here after execution...'}
            </Paper>
          </Paper>
        </Grid>
      </Grid>

      <Snackbar open={toast.open} autoHideDuration={4000} onClose={() => setToast({ ...toast, open: false })}>
        <Alert severity={toast.severity} sx={{ width: '100%' }}>
          {toast.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default ScriptManager;
