import React, { useState, useContext } from 'react';
import {
  Box,
  Drawer as MuiDrawer,
  AppBar as MuiAppBar,
  Toolbar,
  List,
  Typography,
  IconButton,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  useTheme,
  Tooltip,
  styled,
  Avatar,
  useMediaQuery,
  Menu,
  MenuItem,
  Divider,
  TextField,
  InputAdornment,
  ListSubheader,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import SearchIcon from '@mui/icons-material/Search';

import Brightness4Icon from '@mui/icons-material/Brightness4';
import Brightness7Icon from '@mui/icons-material/Brightness7';
import LogoutIcon from '@mui/icons-material/Logout';
import HomeIcon from '@mui/icons-material/Home';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import FingerprintIcon from '@mui/icons-material/Fingerprint';
import { startRegistration } from '@simplewebauthn/browser';
import { ColorModeContext, UserContext } from '../App';
import { APPS_CONFIG as allMenuItems } from '../config/apps';

const drawerWidth = 280;

const Main = styled('main', { shouldForwardProp: (prop) => prop !== 'open' })(
  ({ theme, open }) => ({
    flexGrow: 1,
    padding: theme.spacing(3),
    transition: theme.transitions.create('margin', {
      easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
      duration: 300,
    }),
    marginLeft: `-${drawerWidth}px`,
    ...(open && {
      transition: theme.transitions.create('margin', {
        easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
        duration: 300,
      }),
      marginLeft: 0,
    }),
    [theme.breakpoints.down('sm')]: {
      marginLeft: 0,
    }
  }),
);

const AppBar = styled(MuiAppBar, { shouldForwardProp: (prop) => prop !== 'open' })(
  ({ theme, open }) => ({
    transition: theme.transitions.create(['margin', 'width'], {
      easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
      duration: 300,
    }),
    ...(open && {
      width: `calc(100% - ${drawerWidth}px)`,
      marginLeft: drawerWidth,
      transition: theme.transitions.create(['margin', 'width'], {
        easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
        duration: 300,
      }),
    }),
    [theme.breakpoints.down('sm')]: {
      width: '100%',
      marginLeft: 0,
    }
  }),
);

const DrawerHeader = styled('div')(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  padding: theme.spacing(0, 2),
  // necessary for content to be below app bar
  ...theme.mixins.toolbar,
  justifyContent: 'space-between',
}));

const StyledListItemBtn = styled(ListItemButton)(({ theme, selected }) => ({
  borderRadius: '8px',
  margin: '2px 8px',
  padding: '8px 16px',
  borderLeft: '4px solid transparent',
  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
  '&:hover': {
    backgroundColor: theme.palette.action.hover,
  }
}));

const Layout = ({ children, activeApp, setActiveApp, onLogout }) => {
  const theme = useTheme();
  const colorMode = useContext(ColorModeContext);
  const userContext = useContext(UserContext);
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [open, setOpen] = useState(!isMobile);
  const [anchorEl, setAnchorEl] = useState(null);
  const [menuSearch, setMenuSearch] = useState('');

  const handleProfileMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleProfileMenuClose = () => {
    setAnchorEl(null);
  };

  const handleDrawerOpen = () => {
    setOpen(true);
  };

  const handleDrawerClose = () => {
    setOpen(false);
  };

  const handleRegisterPasskey = async () => {
    handleProfileMenuClose();
    try {
      const optRes = await fetch('/api/webauthn/register/options', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` }
      });
      const options = await optRes.json();

      const attResp = await startRegistration(options);

      const veriRes = await fetch('/api/webauthn/register/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        },
        body: JSON.stringify({ response: attResp })
      });

      if (veriRes.ok) {
        alert("Passkey registered successfully!");
      } else {
        alert("Failed to register Passkey.");
      }
    } catch (e) {
      console.error(e);
      alert("Passkey registration failed or canceled.");
    }
  };

  const menuItems = allMenuItems.filter(item => {
    if (userContext?.is_admin || userContext?.allowed_apps?.includes('*')) return true;
    return userContext?.allowed_apps?.includes(item.id);
  }).filter(item =>
    !menuSearch || item.label.toLowerCase().includes(menuSearch.toLowerCase())
  );

  const groupedItems = menuItems.reduce((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item);
    return acc;
  }, {});

  // Removed admin push from sidebar menuItems

  return (
    <Box sx={{ display: 'flex' }}>
      <AppBar position="fixed" open={open} elevation={0} sx={{
        bgcolor: theme.palette.background.default,
        color: theme.palette.text.primary,
        borderBottom: `1px solid ${theme.palette.divider}`
      }}>
        <Toolbar>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            onClick={handleDrawerOpen}
            edge="start"
            sx={{ mr: 2, ...(open && { display: 'none' }) }}
          >
            <MenuIcon />
          </IconButton>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexGrow: 1 }}>
            <Typography variant="h6" fontWeight="700">
              {activeApp === 'admin' ? 'Admin Settings' : (allMenuItems.find(item => item.id === activeApp)?.label || '')}
            </Typography>
          </Box>

          <Tooltip title="Account & Settings">
            <IconButton onClick={handleProfileMenuOpen} sx={{ p: 0, ml: 2, border: '2px solid', borderColor: 'primary.main', borderRadius: '50%' }}>
              <Avatar sx={{ bgcolor: '#0288d1', width: 36, height: 36, fontSize: '0.75rem', fontWeight: 700 }}>
                {userContext?.username
                  ? (() => {
                    const parts = userContext.username.trim().split(/\s+/);
                    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
                    return userContext.username.substring(0, 2).toUpperCase();
                  })()
                  : 'U'}
              </Avatar>
            </IconButton>
          </Tooltip>

          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={handleProfileMenuClose}
            onClick={handleProfileMenuClose}
            transformOrigin={{ horizontal: 'right', vertical: 'top' }}
            anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
            PaperProps={{
              elevation: 0,
              sx: {
                overflow: 'visible',
                filter: 'drop-shadow(0px 2px 8px rgba(0,0,0,0.32))',
                mt: 1.5,
                width: 200,
                '& .MuiAvatar-root': { width: 32, height: 32, ml: -0.5, mr: 1 },
                '&:before': {
                  content: '""', display: 'block', position: 'absolute', top: 0, right: 14, width: 10, height: 10,
                  bgcolor: 'background.paper', transform: 'translateY(-50%) rotate(45deg)', zIndex: 0,
                },
              },
            }}
          >
            <MenuItem onClick={() => window.location.href = '/'}>
              <ListItemIcon><HomeIcon fontSize="small" /></ListItemIcon>
              Home / Landing
            </MenuItem>

            {userContext?.is_admin && (
              <MenuItem onClick={() => { handleProfileMenuClose(); setActiveApp('admin'); }}>
                <ListItemIcon><AdminPanelSettingsIcon fontSize="small" /></ListItemIcon>
                Admin Settings
              </MenuItem>
            )}

            <MenuItem onClick={colorMode.toggleColorMode}>
              <ListItemIcon>
                {theme.palette.mode === 'dark' ? <Brightness7Icon fontSize="small" /> : <Brightness4Icon fontSize="small" />}
              </ListItemIcon>
              Toggle {theme.palette.mode === 'dark' ? 'Light' : 'Dark'} Mode
            </MenuItem>

            <MenuItem onClick={handleRegisterPasskey}>
              <ListItemIcon><FingerprintIcon fontSize="small" /></ListItemIcon>
              Register Passkey
            </MenuItem>

            <Divider />

            <MenuItem sx={{ color: 'error.main' }} onClick={() => { handleProfileMenuClose(); onLogout(); }}>
              <ListItemIcon sx={{ color: 'error.main' }}><LogoutIcon fontSize="small" /></ListItemIcon>
              Sign Out
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>
      <MuiDrawer
        sx={{
          width: drawerWidth,
          flexShrink: 0,
          '& .MuiDrawer-paper': {
            width: drawerWidth,
            boxSizing: 'border-box',
            borderRight: 'none',
            bgcolor: theme.palette.background.paper, // Use paper color for sidebar
            boxShadow: theme.palette.mode === 'light' ? '4px 0 20px rgba(0,0,0,0.02)' : 'none'
          },
        }}
        variant={isMobile ? "temporary" : "persistent"}
        anchor="left"
        open={open}
        onClose={isMobile ? handleDrawerClose : undefined}
      >
        <DrawerHeader>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Avatar sx={{ bgcolor: 'primary.main', width: 32, height: 32 }} variant="rounded">E</Avatar>
            <Typography variant="subtitle1" fontWeight="800" noWrap>Efficiency Apps</Typography>
          </Box>
          <IconButton onClick={handleDrawerClose}>
            <ChevronLeftIcon />
          </IconButton>
        </DrawerHeader>

        <Box sx={{ px: 2, mb: 1 }}>
          <TextField
            fullWidth
            size="small"
            placeholder="Search apps…"
            value={menuSearch}
            onChange={e => setMenuSearch(e.target.value)}
            autoComplete="new-password"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start"><SearchIcon fontSize="small" color="action" /></InputAdornment>
              ),
              sx: { borderRadius: 2, fontSize: '0.85rem' }
            }}
            sx={{ mb: 1 }}
          />
        </Box>

        <List sx={{ 
          px: 1, 
          overflowY: 'auto', 
          flex: 1,
          '&::-webkit-scrollbar': {
            width: '6px',
          },
          '&::-webkit-scrollbar-track': {
            background: 'transparent',
          },
          '&::-webkit-scrollbar-thumb': {
            background: theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.2)',
            borderRadius: '8px',
          },
          '&::-webkit-scrollbar-thumb:hover': {
            background: theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.3)' : 'rgba(0, 0, 0, 0.3)',
          },
        }}>
          {Object.entries(groupedItems).map(([category, items]) => (
            <React.Fragment key={category}>
              <ListSubheader 
                disableSticky
                sx={{ 
                  bgcolor: 'transparent', 
                  color: 'text.secondary', 
                  fontWeight: 800, 
                  lineHeight: '20px',
                  mt: 1.5,
                  mb: 0.5,
                  textTransform: 'uppercase',
                  fontSize: '0.65rem',
                  letterSpacing: '0.5px'
                }}
              >
                {category}
              </ListSubheader>
              {items.map((item) => (
                <StyledListItemBtn
                  key={item.id}
                  selected={activeApp === item.id}
                  onClick={() => {
                    setActiveApp(item.id);
                    if (isMobile) setOpen(false);
                  }}
                  sx={{
                    '&.Mui-selected': {
                      backgroundColor: theme.palette.mode === 'dark' ? `${item.color}25` : `${item.color}1A`,
                      color: theme.palette.mode === 'dark' ? item.color : theme.palette.text.primary,
                      borderLeft: `4px solid ${item.color}`,
                      '& .MuiListItemIcon-root': {
                        color: item.color,
                      },
                      '&:hover': {
                        backgroundColor: theme.palette.mode === 'dark' ? `${item.color}35` : `${item.color}2A`,
                      }
                    },
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 40, color: item.color, opacity: activeApp === item.id ? 1 : 0.85, transition: 'opacity 0.3s' }}>
                    {item.icon}
                  </ListItemIcon>
                  <ListItemText
                    primary={item.label}
                    primaryTypographyProps={{ fontWeight: activeApp === item.id ? 700 : 500 }}
                  />
                </StyledListItemBtn>
              ))}
            </React.Fragment>
          ))}
        </List>
      </MuiDrawer>
      <Main open={open}>
        <DrawerHeader />
        {children}
      </Main>
    </Box>
  );
};

export default Layout;