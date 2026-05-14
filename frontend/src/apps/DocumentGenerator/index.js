import React, { useState, useEffect, useContext } from 'react';
import { 
  Box, Typography, Button, Paper, Grid, Card, CardContent, CardActions, 
  CircularProgress, IconButton, Alert, Dialog, DialogTitle, DialogContent,
  DialogContentText, DialogActions, Tooltip
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DescriptionIcon from '@mui/icons-material/Description';
import DeleteIcon from '@mui/icons-material/Delete';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import EditIcon from '@mui/icons-material/Edit';
import TemplateEditor from './TemplateEditor';
import DataIngestion from './DataIngestion';

export default function DocumentGenerator() {
  const [view, setView] = useState('list'); // 'list', 'create', 'generate'
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [deleteDialog, setDeleteDialog] = useState({ open: false, id: null });
  const [previewDialog, setPreviewDialog] = useState({ open: false, template: null });

  useEffect(() => {
    if (view === 'list') {
      fetchTemplates();
    }
  }, [view]);

  const fetchTemplates = async () => {
    setLoading(true);
    try {
      const response = await fetch('/documents/templates');
      if (response.ok) {
        const data = await response.json();
        setTemplates(data);
      } else {
        setError('Failed to load templates.');
      }
    } catch (err) {
      setError('Error connecting to backend.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      await fetch(`/documents/templates/${deleteDialog.id}`, { method: 'DELETE' });
      setDeleteDialog({ open: false, id: null });
      fetchTemplates();
    } catch (err) {
      console.error(err);
    }
  };

  const renderList = () => (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h5" fontWeight="bold">My Document Templates</Typography>
        <Button 
          variant="contained" 
          startIcon={<AddIcon />} 
          onClick={() => setView('create')}
        >
          New Template
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

      {loading ? (
        <CircularProgress />
      ) : templates.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center', bgcolor: 'background.paper', borderRadius: 2 }}>
          <DescriptionIcon sx={{ fontSize: 60, color: 'text.secondary', mb: 2 }} />
          <Typography variant="h6" gutterBottom>No Templates Found</Typography>
          <Typography color="text.secondary" sx={{ mb: 3 }}>
            Create your first document template to start generating merged documents automatically.
          </Typography>
          <Button variant="outlined" startIcon={<AddIcon />} onClick={() => setView('create')}>
            Create Template
          </Button>
        </Paper>
      ) : (
        <Grid container spacing={3}>
          {templates.map(pt => (
            <Grid item xs={12} sm={6} md={4} key={pt.id}>
              <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                <CardContent sx={{ flexGrow: 1 }}>
                  <Typography gutterBottom variant="h6" component="div">
                    {pt.name}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {pt.description || "No description provided."}
                  </Typography>
                </CardContent>
                <CardActions sx={{ justifyContent: 'space-between' }}>
                  <Box>
                    <Button 
                      size="small" 
                      startIcon={<PlayArrowIcon />} 
                      variant="contained" 
                      color="primary"
                      onClick={() => {
                        setSelectedTemplate(pt);
                        setView('generate');
                      }}
                      sx={{ mr: 1 }}
                    >
                      Generate Docs
                    </Button>
                    <Tooltip title="Preview">
                      <IconButton size="small" onClick={() => setPreviewDialog({ open: true, template: pt })}>
                        <DescriptionIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Box>
                  <Box>
                    <Tooltip title="Edit">
                      <IconButton size="small" color="primary" onClick={() => { setSelectedTemplate(pt); setView('edit'); }}>
                        <EditIcon fontSize="small"/>
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete">
                      <IconButton size="small" color="error" onClick={() => setDeleteDialog({ open: true, id: pt.id })}>
                        <DeleteIcon fontSize="small"/>
                      </IconButton>
                    </Tooltip>
                  </Box>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Delete Confirmation */}
      <Dialog open={deleteDialog.open} onClose={() => setDeleteDialog({ open: false, id: null })}>
        <DialogTitle>Delete Template</DialogTitle>
        <DialogContent>
          <DialogContentText>Are you sure you want to delete this template? This cannot be undone.</DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog({ open: false, id: null })}>Cancel</Button>
          <Button color="error" variant="contained" onClick={handleDelete}>Delete</Button>
        </DialogActions>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog 
        open={previewDialog.open} 
        onClose={() => setPreviewDialog({ open: false, template: null })}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          Preview: {previewDialog.template?.name}
          <Button onClick={() => setPreviewDialog({ open: false, template: null })}>Close</Button>
        </DialogTitle>
        <DialogContent dividers sx={{ bgcolor: '#e0e5ec', p: 4 }}>
          <Paper 
            elevation={6} 
            sx={{ 
              p: 5, maxWidth: 850, mx: 'auto', bgcolor: '#fff',
              '& table': { borderCollapse: 'collapse', width: '100%', margin: '1em 0' },
              '& td, & th': { border: '1px solid #c0c0c0', padding: '12px' },
              '& th': { backgroundColor: '#f0f4f8', textAlign: 'left', fontWeight: 'bold' },
              '& img': { maxWidth: '100%', height: 'auto', display: 'block', margin: '10px auto' },
              '& hr': { borderTop: '2px solid #eaebf1', margin: '2rem 0' },
              '& h1': { color: '#1a237e', textAlign: 'center', fontWeight: 800 },
              '& h2': { color: '#005b9f' },
              '& blockquote': { borderLeft: '4px solid #005b9f', pl: 2, fontStyle: 'italic', color: '#555' }
            }}
          >
            <div dangerouslySetInnerHTML={{ __html: previewDialog.template?.content_html || '' }} />
          </Paper>
        </DialogContent>
      </Dialog>
    </Box>
  );

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto', width: '100%' }}>
      {view === 'list' && renderList()}
      {view === 'create' && <TemplateEditor onBack={() => setView('list')} />}
      {view === 'edit' && <TemplateEditor onBack={() => setView('list')} existingTemplate={selectedTemplate} />}
      {view === 'generate' && <DataIngestion template={selectedTemplate} onBack={() => setView('list')} />}
    </Box>
  );
}
