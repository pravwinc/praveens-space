import React, { useState, useMemo, createContext, useContext, useEffect } from 'react';
import { ThemeProvider, createTheme, CssBaseline, Box, GlobalStyles } from '@mui/material';
import Layout from './components/Layout';
import Login from './components/Login';
import LandingPage from './components/LandingPage';
import EncoderDecoder from './apps/EncoderDecoder';
import MigrationEstimator from './apps/MigrationEstimator';
import SmtpTester from './apps/SmtpTester';

import PdfSeparator from './apps/PdfSeparator';
import PdfConverter from './apps/PdfConverter';
import PdfMerger from './apps/PdfMerger';
import OcrExtractor from './apps/OcrExtractor';
import UrlUnshortener from './apps/UrlUnshortener';
import VoiceToText from './apps/VoiceToText';
import Automator from './apps/Automator';
import AirSketch from './apps/AirSketch';
import Recorder from './apps/Recorder';
import ScreenshotEditor from './apps/ScreenshotEditor';
import AdminPanel from './apps/AdminPanel';
import PasswordManager from './apps/PasswordManager';
import QrCodeGenerator from './apps/QrCodeGenerator';
import DocumentGenerator from './apps/DocumentGenerator';
import ChartGenerator from './apps/ChartGenerator';
import ScriptManager from './apps/ScriptManager';
import UscisCaseTracker from './apps/UscisCaseTracker';
import TvRemote from './apps/TvRemote';
import SpinWheel from './apps/SpinWheel';
import OsSimulator from './apps/OsSimulator';

// Context to manage color mode and User Session
export const ColorModeContext = createContext({ toggleColorMode: () => { } });
export const UserContext = createContext(null);

function App() {
  const [mode, setMode] = useState(() => {
    return localStorage.getItem('themeMode') || 'dark';
  });

  useEffect(() => {
    localStorage.setItem('themeMode', mode);
  }, [mode]);
  const [isAppMode, setIsAppMode] = useState(false);

  // Check for App Mode (Path-based only)
  useEffect(() => {
    const checkMode = () => {
      const pathname = window.location.pathname;

      // Environment agnostic: Only trigger app mode on /app or /app/something.
      if (pathname === '/app' || pathname.startsWith('/app/')) {
        setIsAppMode(true);
      } else {
        setIsAppMode(false);
      }
    };

    checkMode();
    window.addEventListener('popstate', checkMode); // Handle history changes
    return () => window.removeEventListener('popstate', checkMode);
  }, []);

  // Session timeout constant (30 minutes)
  const SESSION_TIMEOUT = 30 * 60 * 1000;

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userContext, setUserContext] = useState(null);
  const [activeApp, setActiveApp] = useState('encoder');

  const fetchUserInfo = async (token) => {
    try {
      const res = await fetch('/api/auth/me', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setUserContext(data);
        setIsAuthenticated(true);

        // If user is not admin and does not have '*' or 'encoder' access, redirect them to their first available app
        if (!data.is_admin && !data.allowed_apps.includes('*') && !data.allowed_apps.includes(activeApp)) {
          if (data.allowed_apps.length > 0) {
            setActiveApp(data.allowed_apps[0]);
          }
        }
      } else {
        handleLogout();
      }
    } catch (e) {
      handleLogout();
    }
  };

  // Initialize auth state on mount
  useEffect(() => {
    const token = localStorage.getItem('authToken');
    const lastActive = localStorage.getItem('lastActive');
    if (token && lastActive) {
      const timeDiff = Date.now() - parseInt(lastActive, 10);
      if (timeDiff < SESSION_TIMEOUT) {
        fetchUserInfo(token);
      } else {
        handleLogout();
      }
    }
  }, []);

  // Session management effect
  useEffect(() => {
    if (!isAuthenticated) return;
    const updateActivity = () => localStorage.setItem('lastActive', Date.now().toString());
    const checkTimeout = () => {
      const lastActive = localStorage.getItem('lastActive');
      if (lastActive && (Date.now() - parseInt(lastActive, 10) > SESSION_TIMEOUT)) {
        handleLogout();
      }
    };
    updateActivity();
    window.addEventListener('mousemove', updateActivity);
    window.addEventListener('keydown', updateActivity);
    window.addEventListener('click', updateActivity);
    const interval = setInterval(checkTimeout, 60000);
    return () => {
      window.removeEventListener('mousemove', updateActivity);
      window.removeEventListener('keydown', updateActivity);
      window.removeEventListener('click', updateActivity);
      clearInterval(interval);
    };
  }, [isAuthenticated]);

  const handleLogin = (token) => {
    localStorage.setItem('authToken', token);
    localStorage.setItem('lastActive', Date.now().toString());
    fetchUserInfo(token);
  };

  const handleLogout = () => {
    localStorage.removeItem('lastActive');
    localStorage.removeItem('authToken');
    setIsAuthenticated(false);
    setUserContext(null);
  };

  const colorMode = useMemo(
    () => ({
      toggleColorMode: () => {
        setMode((prevMode) => (prevMode === 'light' ? 'dark' : 'light'));
      },
    }),
    [],
  );

  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode,
          ...(mode === 'dark'
            ? {
              // Dark Mode Palette
              primary: { main: '#00f2ff' },
              secondary: { main: '#7b1fa2' },
              background: {
                default: '#05070e',
                paper: '#0d111d',
              },
              text: { primary: '#e2e8f0', secondary: '#94a3b8' },
            }
            : {
              // Light Mode Palette
              primary: { main: '#0078ff' },
              secondary: { main: '#6a1b9a' },
              background: {
                default: '#f8fafc',
                paper: '#ffffff',
                landing: '#ffffff'
              },
              text: { primary: '#1e293b', secondary: '#475569' },
            }),
        },
        typography: {
          fontFamily: '"Inter", "Roboto", "Helvetica", sans-serif',
          h4: { fontWeight: 700, letterSpacing: '-0.5px' },
          h6: { fontWeight: 600 },
          button: { textTransform: 'none', fontWeight: 600, letterSpacing: '0.5px' },
        },
        shape: { borderRadius: 12 },
        components: {
          MuiPaper: {
            styleOverrides: {
              root: {
                backgroundImage: 'none',
                backgroundColor: mode === 'dark' ? 'rgba(13, 17, 29, 0.6)' : 'rgba(255, 255, 255, 0.7)',
                backdropFilter: 'blur(16px)',
                WebkitBackdropFilter: 'blur(16px)',
                border: mode === 'dark' ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(255, 255, 255, 0.4)',
                boxShadow: mode === 'dark' ? '0 8px 32px 0 rgba(0, 0, 0, 0.3)' : '0 8px 32px 0 rgba(31, 38, 135, 0.07)',
              },
            },
          },
          MuiButton: {
            styleOverrides: {
              root: {
                borderRadius: 8,
                padding: '10px 24px',
                boxShadow: 'none',
              },
              containedPrimary: {
                background: mode === 'dark'
                  ? 'linear-gradient(135deg, #00f2ff 0%, #0078ff 100%)'
                  : 'linear-gradient(135deg, #0078ff 0%, #00c6ff 100%)',
                color: '#fff',
                '&:hover': {
                  boxShadow: mode === 'dark' ? '0 0 20px rgba(0, 242, 255, 0.4)' : '0 0 20px rgba(0, 120, 255, 0.4)',
                },
              },
            },
          },
          MuiTextField: {
            styleOverrides: {
              root: {
                '& .MuiFilledInput-root': {
                  backgroundColor: mode === 'dark' ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.04)',
                  '&:hover': { backgroundColor: mode === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' },
                  '&.Mui-focused': { backgroundColor: mode === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' },
                },
              },
            },
          },
        },
      }),
    [mode],
  );

  return (
    <UserContext.Provider value={userContext}>
      <ColorModeContext.Provider value={colorMode}>
        <ThemeProvider theme={theme}>
          <CssBaseline />
          <GlobalStyles
            styles={{
              body: {
                background: mode === 'dark'
                  ? '#05070e radial-gradient(circle at 15% 50%, rgba(139, 125, 255, 0.15), transparent 25%), radial-gradient(circle at 85% 30%, rgba(0, 242, 255, 0.15), transparent 25%) fixed'
                  : '#f0f4f8 radial-gradient(circle at 15% 50%, rgba(139, 125, 255, 0.08), transparent 25%), radial-gradient(circle at 85% 30%, rgba(0, 120, 255, 0.08), transparent 25%) fixed',
                transition: 'background 0.5s ease-in-out'
              }
            }}
          />

          {/* Routing Logic */}
          {!isAppMode ? (
            <LandingPage />
          ) : (
            !isAuthenticated ? (
              <Login onLogin={handleLogin} />
            ) : (
              <Layout
                activeApp={activeApp}
                setActiveApp={setActiveApp}
                onLogout={handleLogout}
              >
                {/* App Container with Fade In Animation */}
                <Box sx={{ animation: 'fadeIn 0.6s ease-out', '@keyframes fadeIn': { from: { opacity: 0, transform: 'translateY(10px)' }, to: { opacity: 1, transform: 'translateY(0)' } } }}>
                  {activeApp === 'encoder' && <EncoderDecoder />}
                  {activeApp === 'migrator' && <MigrationEstimator />}
                  {activeApp === 'smtp' && <SmtpTester />}
                  {activeApp === 'pdf-separator' && <PdfSeparator />}
                  {activeApp === 'pdf-converter' && <PdfConverter />}
                  {activeApp === 'pdf-merger' && <PdfMerger />}
                  {activeApp === 'ocr' && <OcrExtractor />}
                  {activeApp === 'unshortener' && <UrlUnshortener />}
                  {activeApp === 'voice-text' && <VoiceToText />}
                  {activeApp === 'automator' && <Automator />}
                  {activeApp === 'air-sketch' && <AirSketch />}
                  {activeApp === 'recorder' && <Recorder />}
                  {activeApp === 'screenshot' && <ScreenshotEditor />}
                  {activeApp === 'password-manager' && <PasswordManager />}
                  {activeApp === 'admin' && <AdminPanel />}
                  {activeApp === 'chart-generator' && <ChartGenerator />}
                  {activeApp === 'qr-code' && <QrCodeGenerator />}
                  {activeApp === 'document-generator' && <DocumentGenerator />}
                  {activeApp === 'scripts' && <ScriptManager />}
                  {activeApp === 'uscis-tracker' && <UscisCaseTracker />}
                  {activeApp === 'tv-remote' && <TvRemote />}
                  {activeApp === 'spin-wheel' && <SpinWheel />}
                  {activeApp === 'os-simulator' && <OsSimulator />}
                </Box>
              </Layout>
            )
          )}
        </ThemeProvider>
      </ColorModeContext.Provider>
    </UserContext.Provider>
  );
}

export default App;