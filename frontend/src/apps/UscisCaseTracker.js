import React, { useState, useEffect } from 'react';
import {
  Box, Typography, TextField, Button, Paper, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, IconButton, Chip, CircularProgress,
  Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import RefreshIcon from '@mui/icons-material/Refresh';
import AddIcon from '@mui/icons-material/Add';
import DescriptionIcon from '@mui/icons-material/Description';

const UscisCaseTracker = () => {
  const [cases, setCases] = useState([]);
  const [newReceipt, setNewReceipt] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [refreshingId, setRefreshingId] = useState(null);
  
  const [deleteDialog, setDeleteDialog] = useState({ open: false, id: null, receiptNum: '' });

  const fetchCases = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/uscis/', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` }
      });
      if (res.ok) {
        const data = await res.json();
        setCases(data);
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchCases();
  }, []);

  const handleAddCase = async () => {
    if (!newReceipt.trim()) return;
    setLoading(true);
    try {
      if (!localStorage.getItem('authToken')) return;
      const res = await fetch('/api/uscis/', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken')}` 
        },
        body: JSON.stringify({ receipt_number: newReceipt.trim(), notes: newNotes.trim() })
      });
      if (res.ok) {
        const added = await res.json();
        setCases([added, ...cases]);
        setNewReceipt('');
        setNewNotes('');
      } else {
        const err = await res.json();
        alert(`Error: ${err.detail}`);
      }
    } catch (e) {
      console.error('Add case error', e);
    }
    setLoading(false);
  };

  const handleRefreshCase = async (id) => {
    setRefreshingId(id);
    try {
      const res = await fetch(`/api/uscis/${id}/refresh`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` }
      });
      if (res.ok) {
        const updated = await res.json();
        setCases(cases.map(c => c.id === id ? updated : c));
      } else {
         console.error('Refresh Failed');
      }
    } catch (e) {
      console.error('Refresh throw', e);
    }
    setRefreshingId(null);
  };

  const handleDeleteConfirm = async () => {
    try {
      const res = await fetch(`/api/uscis/${deleteDialog.id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` }
      });
      if (res.ok) {
        setCases(cases.filter(c => c.id !== deleteDialog.id));
      }
    } catch (e) {
      console.error('Delete throw', e);
    }
    setDeleteDialog({ open: false, id: null, receiptNum: '' });
  };

  return (
    <Box>
      <Paper className="glass-panel" sx={{ p: 3, mb: 4 }}>
        <Typography variant="h6" mb={2}>Track New Case</Typography>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <TextField 
            label="Receipt Number (e.g. IOE1234567890)" 
            variant="filled" 
            value={newReceipt}
            onChange={(e) => setNewReceipt(e.target.value)}
            sx={{ flexGrow: 1, minWidth: '250px' }}
          />
          <TextField 
            label="Notes / Description" 
            variant="filled" 
            value={newNotes}
            onChange={(e) => setNewNotes(e.target.value)}
            sx={{ flexGrow: 2, minWidth: '250px' }}
          />
          <Button 
            variant="contained" 
            color="primary" 
            onClick={handleAddCase} 
            disabled={loading || !newReceipt.trim()}
            startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <AddIcon />}
            sx={{ height: 56, minWidth: '150px' }}
          >
            Add Case
          </Button>
        </Box>
      </Paper>

      {cases.length > 0 ? (
        <TableContainer component={Paper} className="glass-panel">
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Receipt # / Form</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Notes</TableCell>
                <TableCell sx={{ minWidth: 200 }}>Description</TableCell>
                <TableCell>Last Checked</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {cases.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>
                    <Typography fontWeight="bold">{c.receipt_number}</Typography>
                    {c.form_type && c.form_type !== 'Unknown' && (
                      <Chip size="small" label={c.form_type} variant="outlined" sx={{ mt: 0.5 }} />
                    )}
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600} color={c.status_title?.includes('Error') ? 'error.main' : 'primary.main'}>
                      {c.status_title || 'Unknown'}
                    </Typography>
                  </TableCell>
                  <TableCell>{c.notes || '-'}</TableCell>
                  <TableCell>
                    <Typography variant="caption" color="text.secondary" sx={{ display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {c.status_description || '-'}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    {new Date(c.last_checked + 'Z').toLocaleString()}
                  </TableCell>
                  <TableCell align="right">
                    <IconButton 
                      color="primary" 
                      onClick={() => handleRefreshCase(c.id)}
                      disabled={refreshingId === c.id}
                      title="Fetch latest status"
                    >
                      {refreshingId === c.id ? <CircularProgress size={20} /> : <RefreshIcon />}
                    </IconButton>
                    <IconButton 
                      color="error" 
                      onClick={() => setDeleteDialog({ open: true, id: c.id, receiptNum: c.receipt_number })}
                    >
                      <DeleteIcon />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      ) : (
        <Paper className="glass-panel" sx={{ p: 4, textAlign: 'center' }}>
          <Typography color="text.secondary">No cases tracked yet. Add your receipt number above.</Typography>
        </Paper>
      )}

      {/* Delete Confirmation */}
      <Dialog open={deleteDialog.open} onClose={() => setDeleteDialog({ open: false, id: null, receiptNum: '' })}>
        <DialogTitle>Delete Case</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to stop tracking {deleteDialog.receiptNum}? This action cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog({ open: false, id: null, receiptNum: '' })}>Cancel</Button>
          <Button onClick={handleDeleteConfirm} color="error" variant="contained">Delete</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default UscisCaseTracker;
