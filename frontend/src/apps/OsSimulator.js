import React, { useState, useRef, useEffect } from 'react';
import { Box, Typography, IconButton, Paper, Grid, Button, Tooltip, Avatar, TextField } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import MinimizeIcon from '@mui/icons-material/Minimize';
import CropSquareIcon from '@mui/icons-material/CropSquare';
import WindowIcon from '@mui/icons-material/Window';
import AppleIcon from '@mui/icons-material/Apple';
import TerminalIcon from '@mui/icons-material/Terminal';
import AndroidIcon from '@mui/icons-material/Android';
import PhoneIphoneIcon from '@mui/icons-material/PhoneIphone';

import DescriptionIcon from '@mui/icons-material/Description';
import BrushIcon from '@mui/icons-material/Brush';
import PhotoIcon from '@mui/icons-material/Photo';
import HomeIcon from '@mui/icons-material/Home';
import ArrowBackIosIcon from '@mui/icons-material/ArrowBackIos';
import CheckBoxOutlineBlankIcon from '@mui/icons-material/CheckBoxOutlineBlank';
import CircleIcon from '@mui/icons-material/Circle';
import ComputerIcon from '@mui/icons-material/Computer';

// --- Mini Apps ---

const NotepadApp = () => {
  const [text, setText] = useState('');
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', bgcolor: '#fff', color: '#000' }}>
      <Box sx={{ borderBottom: '1px solid #ccc', p: 0.5, bgcolor: '#f0f0f0', display: 'flex', gap: 1 }}>
        <Button size="small" variant="outlined" sx={{ color: '#000', borderColor: '#ccc' }}>File</Button>
        <Button size="small" variant="outlined" sx={{ color: '#000', borderColor: '#ccc' }}>Edit</Button>
      </Box>
      <TextField
        multiline
        fullWidth
        variant="standard"
        value={text}
        onChange={(e) => setText(e.target.value)}
        InputProps={{ disableUnderline: true, style: { padding: '8px', height: '100%', alignItems: 'flex-start' } }}
        sx={{ flexGrow: 1, '& .MuiInputBase-root': { height: '100%' } }}
        placeholder="Type here..."
      />
    </Box>
  );
};

const PaintApp = () => {
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [color, setColor] = useState('#000000');
  
  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.width = canvas.parentElement.clientWidth;
      canvas.height = canvas.parentElement.clientHeight - 40;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  }, []);

  const startDrawing = (e) => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const clientX = e.clientX || (e.touches && e.touches[0].clientX);
    const clientY = e.clientY || (e.touches && e.touches[0].clientY);
    if(clientX === undefined) return;
    
    ctx.beginPath();
    ctx.moveTo(clientX - rect.left, clientY - rect.top);
    setIsDrawing(true);
  };

  const draw = (e) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const clientX = e.clientX || (e.touches && e.touches[0].clientX);
    const clientY = e.clientY || (e.touches && e.touches[0].clientY);
    if(clientX === undefined) return;

    ctx.lineTo(clientX - rect.left, clientY - rect.top);
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', bgcolor: '#f0f0f0' }}>
      <Box sx={{ display: 'flex', p: 0.5, gap: 1, borderBottom: '1px solid #ccc', alignItems: 'center' }}>
        <input type="color" value={color} onChange={(e) => setColor(e.target.value)} style={{ cursor: 'pointer' }} />
        <Button size="small" variant="outlined" onClick={() => {
            const canvas = canvasRef.current;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        }} sx={{ color: '#000', borderColor: '#ccc', textTransform: 'none' }}>Clear</Button>
      </Box>
      <Box sx={{ flexGrow: 1, overflow: 'hidden' }} onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={stopDrawing} onMouseLeave={stopDrawing} onTouchStart={startDrawing} onTouchMove={draw} onTouchEnd={stopDrawing}>
        <canvas ref={canvasRef} style={{ display: 'block', cursor: 'crosshair' }} />
      </Box>
    </Box>
  );
};

const GalleryApp = () => {
  const images = [
    'https://images.unsplash.com/photo-1682687220742-aba13b6e50ba?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1682687982501-1e58f8100c8b?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1682687218147-9806132dc697?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1472214103451-9374bd1c798e?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=400&q=80',
  ];
  const [selected, setSelected] = useState(null);

  if (selected) {
    return (
        <Box sx={{ position: 'relative', width: '100%', height: '100%', bgcolor: '#000', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <img src={selected} alt="Selected" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
            <IconButton onClick={() => setSelected(null)} sx={{ position: 'absolute', top: 10, left: 10, bgcolor: 'rgba(255,255,255,0.5)' }}><ArrowBackIosIcon fontSize="small" /></IconButton>
        </Box>
    )
  }

  return (
    <Box sx={{ p: 1, bgcolor: '#fff', height: '100%', overflowY: 'auto' }}>
      <Grid container spacing={1}>
        {images.map((src, idx) => (
          <Grid item xs={4} sm={4} md={4} key={idx}>
            <Box onClick={() => setSelected(src)} sx={{ width: '100%', paddingTop: '100%', position: 'relative', cursor: 'pointer', borderRadius: 1, overflow: 'hidden', '&:hover': { opacity: 0.8 } }}>
              <img src={src} alt="Gallery item" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
            </Box>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
};

// --- Window System ---

const DraggableWindow = ({ windowData, updateWindow, bringToFront, closeWindow, osType }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [rel, setRel] = useState({ x: 0, y: 0 });

  const isMac = osType === 'mac';
  const isLinux = osType === 'linux';

  const onMouseDown = (e) => {
    if (e.target.closest('.window-controls')) return; // Don't drag when clicking controls
    if (windowData.isMaximized) return; // Don't drag if maximized
    bringToFront(windowData.id);
    const clientX = e.clientX || (e.touches && e.touches[0].clientX);
    const clientY = e.clientY || (e.touches && e.touches[0].clientY);
    if(clientX === undefined) return;
    
    setIsDragging(true);
    setRel({
      x: clientX - windowData.x,
      y: clientY - windowData.y
    });
    e.stopPropagation();
  };

  const onMouseMove = (e) => {
    if (!isDragging) return;
    const clientX = e.clientX || (e.touches && e.touches[0].clientX);
    const clientY = e.clientY || (e.touches && e.touches[0].clientY);
    if(clientX === undefined) return;
    
    updateWindow(windowData.id, {
      x: clientX - rel.x,
      y: Math.max(0, clientY - rel.y) // prevent dragging above screen
    });
    e.stopPropagation();
  };

  const onMouseUp = () => {
    setIsDragging(false);
  };

  useEffect(() => {
    if (isDragging) {
        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
        document.addEventListener('touchmove', onMouseMove, {passive: false});
        document.addEventListener('touchend', onMouseUp);
    } else {
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
        document.removeEventListener('touchmove', onMouseMove);
        document.removeEventListener('touchend', onMouseUp);
    }
    return () => {
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
        document.removeEventListener('touchmove', onMouseMove);
        document.removeEventListener('touchend', onMouseUp);
    };
  }, [isDragging, rel]);

  if (windowData.isMinimized) return null;

  const getTitleBarConfig = () => {
      if (isMac) return { bgcolor: '#f6f6f6', color: '#000', align: 'center', height: 28, controlsLeft: true, radius: '8px 8px 0 0' };
      if (isLinux) return { bgcolor: '#3e3e3e', color: '#fff', align: 'center', height: 32, controlsLeft: false, radius: '8px 8px 0 0' };
      return { bgcolor: '#fff', color: '#000', align: 'left', height: 32, controlsLeft: false, radius: '0' }; // Windows 10/11 style
  }
  const config = getTitleBarConfig();

  const handleMaximize = () => {
      updateWindow(windowData.id, { isMaximized: !windowData.isMaximized });
  };

  const renderAppContent = () => {
      switch(windowData.type) {
          case 'notepad': return <NotepadApp />;
          case 'paint': return <PaintApp />;
          case 'gallery': return <GalleryApp />;
          default: return <Box p={2}>Unknown App</Box>;
      }
  }

  return (
    <Paper
      elevation={windowData.zIndex > 10 ? 12 : 4}
      sx={{
        position: 'absolute',
        top: windowData.isMaximized ? 0 : windowData.y,
        left: windowData.isMaximized ? 0 : windowData.x,
        width: windowData.isMaximized ? '100%' : windowData.width,
        height: windowData.isMaximized ? '100%' : windowData.height,
        zIndex: windowData.zIndex,
        display: 'flex',
        flexDirection: 'column',
        borderRadius: windowData.isMaximized ? 0 : config.radius,
        overflow: 'hidden',
        border: isMac ? '1px solid rgba(0,0,0,0.2)' : '1px solid #ccc',
        transition: isDragging ? 'none' : 'width 0.2s, height 0.2s, top 0.2s, left 0.2s'
      }}
      onClick={() => bringToFront(windowData.id)}
    >
      <Box
        onMouseDown={onMouseDown}
        onTouchStart={onMouseDown}
        sx={{
          height: config.height,
          bgcolor: config.bgcolor,
          color: config.color,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          px: 1,
          userSelect: 'none',
          cursor: isDragging ? 'grabbing' : (windowData.isMaximized ? 'default' : 'grab'),
          flexShrink: 0
        }}
      >
        {config.controlsLeft && (
            <Box className="window-controls" sx={{ display: 'flex', gap: 0.8, alignItems: 'center' }}>
                <Box onClick={() => closeWindow(windowData.id)} sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: '#ff5f56', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', '&:hover': { opacity: 0.8 } }} />
                <Box onClick={() => updateWindow(windowData.id, { isMinimized: true })} sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: '#ffbd2e', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', '&:hover': { opacity: 0.8 } }} />
                <Box onClick={handleMaximize} sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: '#27c93f', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', '&:hover': { opacity: 0.8 } }} />
            </Box>
        )}

        <Typography variant="body2" sx={{ fontWeight: isMac ? 500 : 400, flexGrow: 1, textAlign: config.align, ml: config.controlsLeft ? 0 : 1, mr: config.controlsLeft ? 1 : 0, fontSize: '0.85rem' }}>
          {windowData.title}
        </Typography>

        {!config.controlsLeft && (
            <Box className="window-controls" sx={{ display: 'flex', height: '100%' }}>
                <IconButton size="small" onClick={() => updateWindow(windowData.id, { isMinimized: true })} sx={{ borderRadius: 0, color: config.color, width: 40, '&:hover': { bgcolor: 'rgba(128,128,128,0.2)' } }}>
                    <MinimizeIcon fontSize="small" sx={{ mb: 1 }} />
                </IconButton>
                <IconButton size="small" onClick={handleMaximize} sx={{ borderRadius: 0, color: config.color, width: 40, '&:hover': { bgcolor: 'rgba(128,128,128,0.2)' } }}>
                    <CropSquareIcon fontSize="small" />
                </IconButton>
                <IconButton size="small" onClick={() => closeWindow(windowData.id)} sx={{ borderRadius: 0, color: config.color, width: 40, '&:hover': { bgcolor: '#e81123', color: '#fff' } }}>
                    <CloseIcon fontSize="small" />
                </IconButton>
            </Box>
        )}
      </Box>

      <Box sx={{ flexGrow: 1, overflow: 'hidden', position: 'relative' }}>
          {renderAppContent()}
      </Box>
    </Paper>
  );
};

// --- Mobile App Wrapper ---

const MobileAppWrapper = ({ app, closeApp }) => {
    const renderContent = () => {
        switch(app.type) {
            case 'notepad': return <NotepadApp />;
            case 'paint': return <PaintApp />;
            case 'gallery': return <GalleryApp />;
            default: return <Box p={2}>Unknown App</Box>;
        }
    }
    return (
        <Box sx={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', bgcolor: '#fff', zIndex: 10, display: 'flex', flexDirection: 'column' }}>
            <Box sx={{ p: 1, display: 'flex', alignItems: 'center', bgcolor: '#f0f0f0', borderBottom: '1px solid #ccc' }}>
                <IconButton size="small" onClick={closeApp}><ArrowBackIosIcon fontSize="small" /></IconButton>
                <Typography variant="subtitle2" sx={{ ml: 1 }}>{app.title}</Typography>
            </Box>
            <Box sx={{ flexGrow: 1, overflow: 'hidden', position: 'relative' }}>
                {renderContent()}
            </Box>
        </Box>
    )
}

// --- Main OS Simulator Component ---

const OsSimulator = () => {
  const [osType, setOsType] = useState('selection'); // selection, windows, mac, linux, android, ios
  const [windows, setWindows] = useState([]);
  const [activeWindowId, setActiveWindowId] = useState(null);
  const containerRef = useRef(null);

  const appsList = [
      { type: 'notepad', title: 'Notepad', icon: <DescriptionIcon sx={{ color: '#2196f3', fontSize: 40 }} /> },
      { type: 'paint', title: 'Paint', icon: <BrushIcon sx={{ color: '#e91e63', fontSize: 40 }} /> },
      { type: 'gallery', title: 'Gallery', icon: <PhotoIcon sx={{ color: '#ff9800', fontSize: 40 }} /> }
  ];

  const launchApp = (appType, title) => {
      const isMobile = osType === 'android' || osType === 'ios';
      
      if (isMobile) {
          // Mobile only has one active app at a time filling the screen
          setWindows([{ id: Date.now().toString(), type: appType, title }]);
      } else {
          // Desktop uses floating windows
          const newId = Date.now().toString();
          // Calculate cascaded position
          const offset = windows.length * 30;
          setWindows(prev => [
              ...prev.map(w => ({...w, zIndex: w.zIndex > 0 ? w.zIndex : 1})),
              { 
                  id: newId, 
                  type: appType, 
                  title, 
                  x: 100 + offset, 
                  y: 100 + offset, 
                  width: 600, 
                  height: 400, 
                  zIndex: 999,
                  isMinimized: false,
                  isMaximized: false
              }
          ]);
          setActiveWindowId(newId);
      }
  };

  const updateWindow = (id, changes) => {
      setWindows(prev => prev.map(w => w.id === id ? { ...w, ...changes } : w));
  };

  const bringToFront = (id) => {
      setActiveWindowId(id);
      setWindows(prev => {
          const maxZ = Math.max(...prev.map(w => w.zIndex || 0), 10);
          return prev.map(w => w.id === id ? { ...w, zIndex: maxZ + 1 } : w);
      });
  };

  const closeWindow = (id) => {
      setWindows(prev => prev.filter(w => w.id !== id));
      if (activeWindowId === id) setActiveWindowId(null);
  };

  const renderSelectionScreen = () => (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', bgcolor: 'background.default', color: 'text.primary', p: 3 }}>
          <Typography variant="h4" fontWeight="800" gutterBottom>Select Operating System</Typography>
          <Typography variant="body1" color="text.secondary" mb={4}>Choose a platform to simulate its environment.</Typography>
          <Grid container spacing={3} justifyContent="center" maxWidth={800}>
              {[
                  { id: 'windows', name: 'Windows', icon: <WindowIcon sx={{ fontSize: 60, color: '#0078D7' }} /> },
                  { id: 'mac', name: 'macOS', icon: <AppleIcon sx={{ fontSize: 60, color: '#000000' }} /> },
                  { id: 'linux', name: 'Linux (Ubuntu)', icon: <TerminalIcon sx={{ fontSize: 60, color: '#E95420' }} /> },
                  { id: 'android', name: 'Android', icon: <AndroidIcon sx={{ fontSize: 60, color: '#3DDC84' }} /> },
                  { id: 'ios', name: 'iOS', icon: <PhoneIphoneIcon sx={{ fontSize: 60, color: '#000000' }} /> },
              ].map(os => (
                  <Grid item xs={12} sm={4} key={os.id}>
                      <Paper 
                        elevation={2} 
                        sx={{ p: 4, display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer', borderRadius: 4, transition: 'transform 0.2s', '&:hover': { transform: 'translateY(-5px)', boxShadow: 6 } }}
                        onClick={() => { setOsType(os.id); setWindows([]); }}
                      >
                          {os.icon}
                          <Typography variant="h6" fontWeight="700" mt={2}>{os.name}</Typography>
                      </Paper>
                  </Grid>
              ))}
          </Grid>
      </Box>
  );

  const renderDesktopEnvironment = () => {
      const bgColors = {
          windows: 'linear-gradient(135deg, #001f3f, #0078D7)',
          mac: 'linear-gradient(to bottom, #2b5876, #4e4376)',
          linux: 'linear-gradient(to right, #300A24, #E95420)'
      };

      return (
          <Box sx={{ position: 'relative', width: '100%', height: '100%', background: bgColors[osType], overflow: 'hidden' }} ref={containerRef}>
              
              {/* Desktop Icons */}
              <Box sx={{ p: 2, display: 'flex', flexDirection: osType === 'linux' ? 'row' : 'column', gap: 3, position: 'absolute', top: osType === 'mac' ? 30 : 0, left: osType === 'linux' ? 60 : 0, zIndex: 1 }}>
                  {appsList.map(app => (
                      <Box key={app.type} onClick={() => launchApp(app.type, app.title)} sx={{ width: 80, display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer', '&:hover .bg': { bgcolor: 'rgba(255,255,255,0.2)' } }}>
                          <Box className="bg" sx={{ width: 56, height: 56, borderRadius: 2, display: 'flex', justifyContent: 'center', alignItems: 'center', bgcolor: 'rgba(0,0,0,0.2)', backdropFilter: 'blur(4px)', transition: '0.2s' }}>
                              {app.icon}
                          </Box>
                          <Typography variant="caption" sx={{ color: '#fff', mt: 1, textShadow: '0 1px 3px rgba(0,0,0,0.8)', textAlign: 'center' }}>{app.title}</Typography>
                      </Box>
                  ))}
              </Box>

              {/* Windows Area */}
              {windows.map(win => (
                  <DraggableWindow 
                      key={win.id} 
                      windowData={win} 
                      updateWindow={updateWindow} 
                      bringToFront={bringToFront} 
                      closeWindow={closeWindow}
                      osType={osType}
                  />
              ))}

              {/* Taskbar / Dock / Topbar */}
              {osType === 'windows' && (
                  <Box sx={{ position: 'absolute', bottom: 0, left: 0, width: '100%', height: 48, bgcolor: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', px: 1, zIndex: 9999 }}>
                      <IconButton sx={{ color: '#00a4ef' }}><WindowIcon /></IconButton>
                      <Box sx={{ display: 'flex', gap: 1, ml: 2 }}>
                          {windows.map(win => (
                              <Button 
                                key={win.id} 
                                size="small" 
                                variant={activeWindowId === win.id && !win.isMinimized ? "contained" : "text"} 
                                sx={{ color: '#fff', textTransform: 'none', borderBottom: activeWindowId === win.id && !win.isMinimized ? '2px solid #00a4ef' : 'none', borderRadius: 0, minWidth: 120, justifyContent: 'flex-start' }}
                                onClick={() => {
                                    if (activeWindowId === win.id && !win.isMinimized) {
                                        updateWindow(win.id, { isMinimized: true });
                                    } else {
                                        updateWindow(win.id, { isMinimized: false });
                                        bringToFront(win.id);
                                    }
                                }}
                              >
                                  {win.title}
                              </Button>
                          ))}
                      </Box>
                  </Box>
              )}

              {osType === 'mac' && (
                  <>
                      {/* Top Menu Bar */}
                      <Box sx={{ position: 'absolute', top: 0, left: 0, width: '100%', height: 28, bgcolor: 'rgba(255,255,255,0.8)', backdropFilter: 'blur(20px)', display: 'flex', alignItems: 'center', px: 2, zIndex: 9999, fontSize: '0.85rem', fontWeight: 500, color: '#000', gap: 3 }}>
                          <AppleIcon fontSize="small" />
                          <Typography variant="body2" fontWeight={700}>Simulator</Typography>
                          <Typography variant="body2">File</Typography>
                          <Typography variant="body2">Edit</Typography>
                          <Typography variant="body2">View</Typography>
                      </Box>
                      {/* Bottom Dock */}
                      <Box sx={{ position: 'absolute', bottom: 10, left: '50%', transform: 'translateX(-50%)', height: 64, bgcolor: 'rgba(255,255,255,0.4)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.5)', borderRadius: 4, display: 'flex', alignItems: 'center', px: 1, gap: 1, zIndex: 9999 }}>
                          {appsList.map(app => (
                              <Tooltip title={app.title} placement="top" key={app.type}>
                                  <IconButton onClick={() => launchApp(app.type, app.title)} sx={{ bgcolor: 'rgba(255,255,255,0.8)', '&:hover': { transform: 'scale(1.2)', bgcolor: '#fff' }, transition: 'all 0.2s', width: 48, height: 48 }}>
                                      {app.icon}
                                  </IconButton>
                              </Tooltip>
                          ))}
                      </Box>
                  </>
              )}

              {osType === 'linux' && (
                  <>
                      {/* Top Bar */}
                      <Box sx={{ position: 'absolute', top: 0, left: 0, width: '100%', height: 28, bgcolor: '#111', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', px: 2, zIndex: 9999, fontSize: '0.85rem', fontWeight: 500 }}>
                          Ubuntu Simulator
                      </Box>
                      {/* Left Dock */}
                      <Box sx={{ position: 'absolute', top: 28, left: 0, width: 64, height: 'calc(100% - 28px)', bgcolor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(10px)', display: 'flex', flexDirection: 'column', alignItems: 'center', py: 2, gap: 2, zIndex: 9998 }}>
                          <IconButton sx={{ color: '#fff', bgcolor: 'rgba(255,255,255,0.1)' }}><WindowIcon /></IconButton>
                          {appsList.map(app => (
                              <Tooltip title={app.title} placement="right" key={app.type}>
                                  <IconButton onClick={() => launchApp(app.type, app.title)} sx={{ bgcolor: 'rgba(255,255,255,0.8)', '&:hover': { bgcolor: '#fff' }, width: 40, height: 40 }}>
                                      {app.icon}
                                  </IconButton>
                              </Tooltip>
                          ))}
                      </Box>
                  </>
              )}
          </Box>
      )
  };

  const renderMobileEnvironment = () => {
      const isIOS = osType === 'ios';
      const activeApp = windows.length > 0 ? windows[0] : null;

      return (
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', bgcolor: 'background.default' }}>
              {/* Phone Frame */}
              <Box sx={{ 
                  width: 360, 
                  height: 720, 
                  bgcolor: '#000', 
                  borderRadius: isIOS ? '40px' : '20px', 
                  p: 1.5, 
                  position: 'relative', 
                  boxShadow: '0 20px 40px rgba(0,0,0,0.3)',
                  border: '2px solid #444'
              }}>
                  {/* Screen Content */}
                  <Box sx={{ 
                      width: '100%', 
                      height: '100%', 
                      bgcolor: '#fff', 
                      borderRadius: isIOS ? '32px' : '12px', 
                      overflow: 'hidden', 
                      position: 'relative',
                      background: isIOS ? 'url(https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80) center/cover' : 'url(https://images.unsplash.com/photo-1550684848-fac1c5b4e853?auto=format&fit=crop&w=600&q=80) center/cover'
                  }}>
                      {/* Notch / Camera area */}
                      {isIOS && <Box sx={{ position: 'absolute', top: 0, left: '50%', transform: 'translateX(-50%)', width: 120, height: 30, bgcolor: '#000', borderBottomLeftRadius: 16, borderBottomRightRadius: 16, zIndex: 99 }} />}
                      
                      {/* Top Status Bar */}
                      <Box sx={{ position: 'absolute', top: 0, left: 0, width: '100%', height: 30, display: 'flex', justifyContent: 'space-between', alignItems: 'center', px: 3, color: '#fff', fontSize: '0.75rem', fontWeight: 600, zIndex: 98 }}>
                          <span>12:00</span>
                          <span>100%</span>
                      </Box>

                      {/* Apps Grid */}
                      <Grid container spacing={2} sx={{ p: 4, pt: 8, position: 'absolute', top: 0, left: 0, width: '100%', zIndex: 1 }}>
                          {appsList.map(app => (
                              <Grid item xs={3} key={app.type} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                                  <Box onClick={() => launchApp(app.type, app.title)} sx={{ width: 60, height: 60, borderRadius: isIOS ? 4 : '50%', bgcolor: 'rgba(255,255,255,0.9)', display: 'flex', justifyContent: 'center', alignItems: 'center', cursor: 'pointer', mb: 0.5, boxShadow: '0 4px 10px rgba(0,0,0,0.1)' }}>
                                      {app.icon}
                                  </Box>
                                  <Typography variant="caption" sx={{ color: '#fff', textShadow: '0 1px 2px rgba(0,0,0,0.8)' }}>{app.title}</Typography>
                              </Grid>
                          ))}
                      </Grid>

                      {/* Active App Layer */}
                      {activeApp && <MobileAppWrapper app={activeApp} closeApp={() => setWindows([])} />}

                      {/* Bottom Dock / Navigation */}
                      {!activeApp && isIOS && (
                          <Box sx={{ position: 'absolute', bottom: 16, left: '50%', transform: 'translateX(-50%)', width: '90%', height: 80, bgcolor: 'rgba(255,255,255,0.4)', backdropFilter: 'blur(20px)', borderRadius: 6, display: 'flex', justifyContent: 'space-evenly', alignItems: 'center', px: 1, zIndex: 1 }}>
                               <Box sx={{ width: 60, height: 60, borderRadius: 4, bgcolor: 'rgba(255,255,255,0.9)', display: 'flex', justifyContent: 'center', alignItems: 'center', cursor: 'pointer' }}>
                                  <HomeIcon sx={{ color: '#f44336', fontSize: 36 }} />
                               </Box>
                               <Box sx={{ width: 60, height: 60, borderRadius: 4, bgcolor: 'rgba(255,255,255,0.9)', display: 'flex', justifyContent: 'center', alignItems: 'center', cursor: 'pointer' }}>
                                  <BrushIcon sx={{ color: '#9c27b0', fontSize: 36 }} />
                               </Box>
                          </Box>
                      )}
                      
                      {!isIOS && (
                          <Box sx={{ position: 'absolute', bottom: 0, left: 0, width: '100%', height: 48, bgcolor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'space-around', alignItems: 'center', zIndex: 99 }}>
                              <IconButton size="small" sx={{ color: '#fff' }}><ArrowBackIosIcon fontSize="small" /></IconButton>
                              <IconButton size="small" sx={{ color: '#fff' }} onClick={() => setWindows([])}><CircleIcon fontSize="small" /></IconButton>
                              <IconButton size="small" sx={{ color: '#fff' }}><CheckBoxOutlineBlankIcon fontSize="small" /></IconButton>
                          </Box>
                      )}

                      {isIOS && (
                          <Box sx={{ position: 'absolute', bottom: 8, left: '50%', transform: 'translateX(-50%)', width: 120, height: 4, bgcolor: '#fff', borderRadius: 2, zIndex: 99, cursor: 'pointer' }} onClick={() => setWindows([])} />
                      )}

                  </Box>
              </Box>
          </Box>
      )
  }

  return (
    <Box sx={{ height: '85vh', width: '100%', display: 'flex', flexDirection: 'column', bgcolor: 'background.paper', borderRadius: 3, overflow: 'hidden', border: '1px solid', borderColor: 'divider' }}>
        {/* Header / Controls */}
        <Box sx={{ p: 1.5, borderBottom: '1px solid', borderColor: 'divider', display: 'flex', justifyContent: 'space-between', alignItems: 'center', bgcolor: 'background.default' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <ComputerIcon color="primary" />
                <Typography variant="h6" fontWeight="bold">OS Simulator</Typography>
                {osType !== 'selection' && (
                    <Typography variant="body2" color="text.secondary" sx={{ ml: 2, textTransform: 'capitalize' }}>Current: {osType === 'mac' ? 'macOS' : osType}</Typography>
                )}
            </Box>
            {osType !== 'selection' && (
                <Button variant="outlined" size="small" onClick={() => setOsType('selection')}>Exit OS</Button>
            )}
        </Box>

        {/* Content Area */}
        <Box sx={{ flexGrow: 1, overflow: 'hidden', position: 'relative' }}>
            {osType === 'selection' && renderSelectionScreen()}
            {['windows', 'mac', 'linux'].includes(osType) && renderDesktopEnvironment()}
            {['android', 'ios'].includes(osType) && renderMobileEnvironment()}
        </Box>
    </Box>
  );
};

export default OsSimulator;
