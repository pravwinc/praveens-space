import React from 'react';
import CodeIcon from '@mui/icons-material/Code';
import ComputerIcon from '@mui/icons-material/Computer';
import CasinoIcon from '@mui/icons-material/Casino';
import InsertChartOutlinedIcon from '@mui/icons-material/InsertChartOutlined';
import EmailIcon from '@mui/icons-material/Email';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import CallSplitIcon from '@mui/icons-material/CallSplit';
import MergeTypeIcon from '@mui/icons-material/MergeType';
import TextFieldsIcon from '@mui/icons-material/TextFields';
import InsertLinkIcon from '@mui/icons-material/InsertLink';
import RecordVoiceOverIcon from '@mui/icons-material/RecordVoiceOver';
import SpeedIcon from '@mui/icons-material/Speed';
import AutoModeIcon from '@mui/icons-material/AutoMode';
import GestureIcon from '@mui/icons-material/Gesture';
import RadioButtonCheckedIcon from '@mui/icons-material/RadioButtonChecked';
import ScreenshotMonitorIcon from '@mui/icons-material/ScreenshotMonitor';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import DescriptionIcon from '@mui/icons-material/Description';
import TerminalIcon from '@mui/icons-material/Terminal';
import PasswordIcon from '@mui/icons-material/Password';
import SettingsRemoteIcon from '@mui/icons-material/SettingsRemote';

export const APPS_CONFIG = [
    // IoT & Smart Devices
    { id: 'tv-remote', label: 'Global TV Remote', icon: <SettingsRemoteIcon />, category: 'IoT & Smart Devices', color: '#10b981' },

    // Utility & Development
    { id: 'encoder', label: 'Encoder / Decoder', icon: <CodeIcon />, category: 'Utility & Development', color: '#00bcd4' },
    { id: 'smtp', label: 'SMTP Tester', icon: <EmailIcon />, category: 'Utility & Development', color: '#f5b041' },
    { id: 'automator', label: 'Automator', icon: <AutoModeIcon />, category: 'Utility & Development', color: '#4caf50' },
    { id: 'chart-generator', label: 'Chart Generator', icon: <InsertChartOutlinedIcon />, category: 'Utility & Development', color: '#00e5ff' },
    { id: 'scripts', label: 'Script Manager', icon: <TerminalIcon />, category: 'Utility & Development', color: '#f44336' },
    { id: 'migrator', label: 'Migration Estimator', icon: <SpeedIcon />, category: 'Utility & Development', color: '#2196f3' },
    { id: 'unshortener', label: 'URL Unshortener', icon: <InsertLinkIcon />, category: 'Utility & Development', color: '#9c27b0' },
    
    // Document & Media
    { id: 'ocr', label: 'OCR Extractor', icon: <TextFieldsIcon />, category: 'Document & Media', color: '#fbc02d' },
    { id: 'pdf-separator', label: 'PDF Separator', icon: <CallSplitIcon />, category: 'Document & Media', color: '#d32f2f' },
    { id: 'pdf-converter', label: 'PDF Converter', icon: <PictureAsPdfIcon />, category: 'Document & Media', color: '#e91e63' },
    { id: 'pdf-merger', label: 'PDF Merger', icon: <MergeTypeIcon />, category: 'Document & Media', color: '#ff9800' },
    { id: 'document-generator', label: 'Document Generator', icon: <DescriptionIcon />, category: 'Document & Media', color: '#00acc1' },
    { id: 'voice-text', label: 'Voice & Translate Pro', icon: <RecordVoiceOverIcon />, category: 'Document & Media', color: '#7cb342' },
    { id: 'air-sketch', label: 'Air-Sketch Pro', icon: <GestureIcon />, category: 'Document & Media', color: '#afb42b' },
    { id: 'recorder', label: 'Recorder', icon: <RadioButtonCheckedIcon />, category: 'Document & Media', color: '#ff5722' },
    { id: 'screenshot', label: 'Snip & Sketch', icon: <ScreenshotMonitorIcon />, category: 'Document & Media', color: '#607d8b' },

    // Security & Identity
    { id: 'password-manager', label: 'Password Manager', icon: <PasswordIcon />, category: 'Security & Identity', color: '#3f51b5' },
    { id: 'qr-code', label: 'QR Code Generator', icon: <QrCode2Icon />, category: 'Security & Identity', color: '#009688' },
    { id: 'uscis-tracker', label: 'USCIS Case Tracker', icon: <DescriptionIcon />, category: 'Security & Identity', color: '#795548' },

    // Entertainment
    { id: 'os-simulator', label: 'OS Simulator', icon: <ComputerIcon />, category: 'Entertainment', color: '#673ab7' },
    { id: 'spin-wheel', label: 'Decision Wheel', icon: <CasinoIcon />, category: 'Entertainment', color: '#FF5722' },
];
