import React, { useState } from 'react';
import { 
  Box, Typography, Button, Paper, TextField, IconButton, 
  Divider, CircularProgress, Alert 
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';

export default function DataIngestion({ template, onBack }) {
  const [file, setFile] = useState(null);
  const [sheetUrl, setSheetUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleGenAction = async () => {
    if (!file && !sheetUrl) {
      setError("Please upload a file or provide a Google Sheet URL.");
      return;
    }
    
    setError(null);
    setLoading(true);

    const formData = new FormData();
    formData.append("template_id", template.id);
    if (file) formData.append("file", file);
    if (sheetUrl) formData.append("google_sheet_url", sheetUrl);

    try {
      const response = await fetch("/documents/generate", {
        method: "POST",
        body: formData,
      });
      
      if (response.ok) {
        // Handle file download
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        
        let filename = `documents_${template.name}.zip`;
        const disposition = response.headers.get('Content-Disposition');
        if (disposition && disposition.indexOf('attachment') !== -1) {
          const filenameRegex = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/;
          const matches = filenameRegex.exec(disposition);
          if (matches != null && matches[1]) { 
            filename = matches[1].replace(/['"]/g, '');
          }
        }
        
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        onBack();
      } else {
        const data = await response.json();
        setError(data.detail || "Error generating documents.");
      }
    } catch (err) {
      console.error(err);
      setError("Failed to connect to backend");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <IconButton onClick={onBack} sx={{ mr: 2 }}>
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="h5" fontWeight="bold">Generate Documents</Typography>
      </Box>

      <Paper sx={{ p: 4, maxWidth: 600, mx: 'auto', borderRadius: 2 }}>
        <Typography variant="h6" sx={{ mb: 1, color: 'primary.main' }}>
          Template: {template?.name}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
          Provide the data source to merge with this template. The data source columns should map to the variables in your template (e.g. <code>first_name</code>).
        </Typography>

        {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

        <Box sx={{ 
          border: '2px dashed', borderColor: 'primary.main', 
          borderRadius: 2, p: 4, textAlign: 'center', mb: 3,
          bgcolor: 'background.default'
        }}>
          <input
            accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel, application/json"
            style={{ display: 'none' }}
            id="file-upload"
            type="file"
            onChange={(e) => { setFile(e.target.files[0]); setSheetUrl(""); }}
          />
          <label htmlFor="file-upload">
            <Button variant="outlined" component="span" startIcon={<CloudUploadIcon />} size="large">
              Upload CSV, Excel, or JSON
            </Button>
          </label>
          {file && (
            <Typography variant="body2" sx={{ mt: 2, fontWeight: 'bold' }}>
              Selected file: {file.name}
            </Typography>
          )}
        </Box>

        <Divider sx={{ my: 3 }}>OR</Divider>

        <TextField
          fullWidth
          label="Google Sheets URL"
          variant="outlined"
          placeholder="https://docs.google.com/spreadsheets/d/.../edit"
          value={sheetUrl}
          onChange={(e) => { setSheetUrl(e.target.value); setFile(null); }}
          disabled={!!file}
          sx={{ mb: 2 }}
          helperText="Ensure the sheet is set to 'Anyone with the link can view'"
        />

        <Box sx={{ mt: 4, display: 'flex', justifyContent: 'flex-end' }}>
          <Button 
            variant="contained" 
            size="large" 
            onClick={handleGenAction}
            disabled={loading || (!file && !sheetUrl)}
            sx={{ px: 4 }}
          >
            {loading ? <CircularProgress size={24} color="inherit" /> : "Merge & Download ZIP"}
          </Button>
        </Box>
      </Paper>
    </Box>
  );
}
