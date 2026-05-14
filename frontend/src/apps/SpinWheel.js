import React, { useState, useRef, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  TextField,
  IconButton,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  useTheme,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import CasinoIcon from '@mui/icons-material/Casino';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';

const defaultColors = [
  '#FF5722', '#4CAF50', '#2196F3', '#FFEB3B', '#9C27B0',
  '#00BCD4', '#E91E63', '#8BC34A', '#FF9800', '#673AB7'
];

const SpinWheel = () => {
  const theme = useTheme();
  const [items, setItems] = useState([
    'Option 1', 'Option 2', 'Option 3', 'Option 4', 'Option 5', 'Option 6'
  ]);
  const [newItem, setNewItem] = useState('');
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  
  const canvasRef = useRef(null);

  useEffect(() => {
    drawWheel();
  }, [items, rotation, theme.palette.mode]);

  const drawWheel = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    const radius = Math.min(width, height) / 2 - 10;
    const centerX = width / 2;
    const centerY = height / 2;

    ctx.clearRect(0, 0, width, height);

    if (items.length === 0) {
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
      ctx.fillStyle = theme.palette.mode === 'dark' ? '#333' : '#eee';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = theme.palette.divider;
      ctx.stroke();
      return;
    }

    const sliceAngle = (2 * Math.PI) / items.length;

    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate((rotation * Math.PI) / 180);

    for (let i = 0; i < items.length; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius, i * sliceAngle, (i + 1) * sliceAngle);
      ctx.lineTo(0, 0);
      ctx.fillStyle = defaultColors[i % defaultColors.length];
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = theme.palette.background.paper;
      ctx.stroke();

      // Text
      ctx.save();
      ctx.rotate(i * sliceAngle + sliceAngle / 2);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 16px Inter, sans-serif';
      ctx.shadowColor = 'rgba(0,0,0,0.5)';
      ctx.shadowBlur = 4;
      ctx.fillText(items[i], radius - 20, 5);
      ctx.restore();
    }

    ctx.restore();

    // Center circle
    ctx.beginPath();
    ctx.arc(centerX, centerY, 20, 0, 2 * Math.PI);
    ctx.fillStyle = theme.palette.background.paper;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = theme.palette.text.primary;
    ctx.stroke();

    // Pointer (triangle at the top)
    ctx.beginPath();
    ctx.moveTo(centerX, 5);
    ctx.lineTo(centerX - 15, 25);
    ctx.lineTo(centerX + 15, 25);
    ctx.closePath();
    ctx.fillStyle = theme.palette.text.primary;
    ctx.fill();
  };

  const handleAddItem = () => {
    if (newItem.trim() && !items.includes(newItem.trim())) {
      setItems([...items, newItem.trim()]);
      setNewItem('');
    }
  };

  const handleDeleteItem = (index) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const handleSpin = () => {
    if (items.length === 0 || isSpinning) return;

    setIsSpinning(true);
    setSelectedItem(null);

    // Calculate random rotation
    const spinSpins = 5 + Math.random() * 5; // 5 to 10 full rotations
    const extraDegrees = Math.random() * 360;
    const totalRotation = spinSpins * 360 + extraDegrees;
    
    const duration = 4000; // 4 seconds
    const startRotation = rotation;
    const startTime = performance.now();

    const animateSpin = (time) => {
      const elapsed = time - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Easing out cubic
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const currentRotation = startRotation + totalRotation * easeOut;
      
      setRotation(currentRotation);

      if (progress < 1) {
        requestAnimationFrame(animateSpin);
      } else {
        setIsSpinning(false);
        // Calculate the winning item
        // The pointer is at the top (270 degrees in standard circle math, but we rotate the context)
        // Actually, pointer is at angle -90 degrees (or 270 degrees).
        const normalizedRotation = currentRotation % 360;
        const sliceDegrees = 360 / items.length;
        
        // We need to find which slice is at the top (270 degrees)
        // When rotation is 0, slice 0 goes from 0 to sliceDegrees. Top is at 270.
        // It means slice 0 is NOT at the top. 
        // We can just calculate the angle pointing upwards relative to the rotated wheel.
        const pointerAngle = (360 - normalizedRotation + 270) % 360;
        const winningIndex = Math.floor(pointerAngle / sliceDegrees);
        setSelectedItem(items[winningIndex]);
        setDialogOpen(true);
      }
    };

    requestAnimationFrame(animateSpin);
  };

  return (
    <Box sx={{ maxWidth: 1000, mx: 'auto', p: 3 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 4, gap: 2 }}>
        <CasinoIcon sx={{ fontSize: 40, color: 'primary.main' }} />
        <Typography variant="h4" fontWeight="800">
          Decision Wheel
        </Typography>
      </Box>

      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 4 }}>
        
        {/* Wheel Section */}
        <Paper elevation={3} sx={{ 
          flex: 1, 
          p: 4, 
          display: 'flex', 
          flexDirection: 'column', 
          alignItems: 'center',
          borderRadius: 4,
          background: theme.palette.mode === 'dark' 
            ? 'linear-gradient(145deg, #1e293b, #0f172a)' 
            : 'linear-gradient(145deg, #ffffff, #f1f5f9)'
        }}>
          <canvas
            ref={canvasRef}
            width={400}
            height={400}
            style={{ 
              maxWidth: '100%', 
              height: 'auto',
              filter: 'drop-shadow(0px 10px 20px rgba(0,0,0,0.2))'
            }}
          />
          <Button
            variant="contained"
            color="primary"
            size="large"
            onClick={handleSpin}
            disabled={isSpinning || items.length === 0}
            sx={{ 
              mt: 4, 
              px: 6, 
              py: 1.5, 
              fontSize: '1.2rem',
              borderRadius: 8,
              boxShadow: '0 8px 16px rgba(0, 120, 255, 0.3)',
            }}
          >
            {isSpinning ? 'SPINNING...' : 'SPIN THE WHEEL'}
          </Button>
        </Paper>

        {/* List Section */}
        <Paper elevation={3} sx={{ 
          width: { xs: '100%', md: '350px' }, 
          p: 3, 
          borderRadius: 4,
          display: 'flex',
          flexDirection: 'column'
        }}>
          <Typography variant="h6" fontWeight="bold" mb={2}>
            Wheel Items ({items.length})
          </Typography>
          
          <Box sx={{ display: 'flex', gap: 1, mb: 3 }}>
            <TextField
              fullWidth
              size="small"
              placeholder="Add new item..."
              value={newItem}
              onChange={(e) => setNewItem(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleAddItem()}
            />
            <IconButton color="primary" onClick={handleAddItem}>
              <AddCircleOutlineIcon />
            </IconButton>
          </Box>

          <List sx={{ 
            flexGrow: 1, 
            overflowY: 'auto', 
            maxHeight: '400px',
            bgcolor: 'background.default',
            borderRadius: 2,
          }}>
            {items.map((item, index) => (
              <ListItem key={index} divider={index !== items.length - 1}>
                <ListItemText primary={item} />
                <ListItemSecondaryAction>
                  <IconButton edge="end" onClick={() => handleDeleteItem(index)} color="error" size="small">
                    <DeleteIcon />
                  </IconButton>
                </ListItemSecondaryAction>
              </ListItem>
            ))}
            {items.length === 0 && (
              <Typography color="text.secondary" textAlign="center" py={4}>
                No items added yet.
              </Typography>
            )}
          </List>
        </Paper>

      </Box>

      {/* Winner Dialog */}
      <Dialog 
        open={dialogOpen} 
        onClose={() => setDialogOpen(false)}
        PaperProps={{
          sx: {
            borderRadius: 4,
            p: 2,
            textAlign: 'center',
            minWidth: 300
          }
        }}
      >
        <DialogTitle sx={{ pb: 1 }}>
          <EmojiEventsIcon sx={{ fontSize: 60, color: '#FFD700', mb: 1 }} />
          <Typography variant="h4" fontWeight="900" color="primary">
            We have a winner!
          </Typography>
        </DialogTitle>
        <DialogContent>
          <Typography variant="h3" fontWeight="bold" sx={{ my: 2 }}>
            {selectedItem}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ justifyContent: 'center', pb: 2 }}>
          <Button variant="contained" onClick={() => setDialogOpen(false)} size="large" sx={{ borderRadius: 8, px: 4 }}>
            Awesome!
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default SpinWheel;
