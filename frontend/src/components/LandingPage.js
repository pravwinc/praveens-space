import React, { useContext } from 'react';
import { Box, Typography, Button, Container, Grid, Paper, Stack, IconButton, useTheme, Avatar, Chip, Tooltip, alpha } from '@mui/material';
import { ArrowForward, AutoAwesome, Speed, Security, Brightness4, Brightness7, KeyboardArrowDown, RocketLaunch, Memory, PrecisionManufacturing, Bolt } from '@mui/icons-material';
import { ColorModeContext } from '../App';

const LandingPage = () => {
    const theme = useTheme();
    const colorMode = useContext(ColorModeContext);
    const isDark = theme.palette.mode === 'dark';

    const handleAppNavigation = () => {
        // Uniform navigation for both DEV and PROD: Use /app path
        window.history.pushState({}, '', '/app');
        window.dispatchEvent(new PopStateEvent('popstate'));
    };

    return (
        <Box sx={{
            minHeight: '100vh',
            bgcolor: 'background.default',
            color: 'text.primary',
            fontFamily: '"Inter", -apple-system, sans-serif',
            overflowX: 'hidden',
            transition: 'all 0.5s ease',
            position: 'relative'
        }}>
            {/* Cosmic Background Elements */}
            <Box sx={{
                position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 0, pointerEvents: 'none',
                overflow: 'hidden'
            }}>
                <Box sx={{
                    position: 'absolute', top: '-10%', left: '-10%', right: '-10%', bottom: '-10%',
                    background: isDark
                        ? 'radial-gradient(circle at 20% 40%, rgba(139, 125, 255, 0.15), transparent 40%), radial-gradient(circle at 80% 60%, rgba(0, 242, 255, 0.15), transparent 40%)'
                        : 'radial-gradient(circle at 20% 40%, rgba(139, 125, 255, 0.08), transparent 40%), radial-gradient(circle at 80% 60%, rgba(0, 120, 255, 0.08), transparent 40%)',
                    animation: 'float 15s ease-in-out infinite'
                }} />
                {/* Simulated stars */}
                {[...Array(80)].map((_, i) => {
                    const size = Math.random() * 3 + 1;
                    return (
                        <Box key={i} sx={{
                            position: 'absolute',
                            width: size,
                            height: size,
                            bgcolor: isDark ? (Math.random() > 0.8 ? '#00f2ff' : 'rgba(255,255,255,0.8)') : 'rgba(0,120,255,0.3)',
                            borderRadius: '50%',
                            top: `${Math.random() * 100}%`,
                            left: `${Math.random() * 100}%`,
                            animation: `twinkle ${Math.random() * 4 + 2}s infinite ${Math.random() * 2}s`,
                            boxShadow: isDark ? `0 0 ${size * 3}px rgba(255,255,255,0.8)` : 'none'
                        }} />
                    );
                })}

                {/* Shooting stars */}
                {[...Array(6)].map((_, i) => (
                    <Box key={`shooting-${i}`} sx={{
                        position: 'absolute',
                        top: `${Math.random() * -20}%`,
                        left: `${Math.random() * 100 + 20}%`,
                        height: '2px',
                        background: isDark
                            ? 'linear-gradient(-45deg, rgba(255,255,255,1), rgba(0,0,255,0))'
                            : 'linear-gradient(-45deg, rgba(0,120,255,1), rgba(0,0,255,0))',
                        borderRadius: '999px',
                        filter: isDark ? 'drop-shadow(0 0 6px rgba(200,200,255,1))' : 'none',
                        animation: `shooting-star ${Math.random() * 6 + 4}s linear infinite ${Math.random() * 5}s`,
                        transform: 'rotate(-45deg)',
                        opacity: 0,
                        zIndex: 0
                    }} />
                ))}

                {/* Cosmic Nebulas */}
                <Box sx={{
                    position: 'absolute', top: '5%', left: '55%', width: '50vw', height: '50vw',
                    background: isDark ? 'radial-gradient(circle, rgba(139, 125, 255, 0.15) 0%, transparent 60%)' : 'radial-gradient(circle, rgba(139, 125, 255, 0.04) 0%, transparent 60%)',
                    filter: 'blur(70px)',
                    animation: 'rotate-galaxy 60s linear infinite, pulse-glow 8s ease-in-out infinite',
                    pointerEvents: 'none',
                    mixBlendMode: isDark ? 'screen' : 'normal'
                }} />
                <Box sx={{
                    position: 'absolute', top: '40%', left: '-15%', width: '60vw', height: '60vw',
                    background: isDark ? 'radial-gradient(circle, rgba(0, 242, 255, 0.12) 0%, transparent 60%)' : 'radial-gradient(circle, rgba(0, 120, 255, 0.03) 0%, transparent 60%)',
                    filter: 'blur(80px)',
                    animation: 'rotate-galaxy 80s linear infinite reverse, pulse-glow 12s ease-in-out infinite 2s',
                    pointerEvents: 'none',
                    mixBlendMode: isDark ? 'screen' : 'normal'
                }} />
            </Box>

            {/* Sticky Navbar */}
            <Box className={isDark ? "glass-panel" : "glass-panel-light"} sx={{
                position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100,
                borderLeft: 'none', borderRight: 'none', borderTop: 'none', borderRadius: 0,
                py: 2
            }}>
                <Container maxWidth="lg" sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Stack direction="row" alignItems="center" spacing={1.5}>
                        <Avatar sx={{
                            width: 36, height: 36,
                            bgcolor: isDark ? 'white' : 'black',
                            color: isDark ? 'black' : 'white',
                            fontWeight: 800, fontSize: 16
                        }}>P</Avatar>
                        <Typography variant="h6" fontWeight="800" sx={{ letterSpacing: -0.5 }}>
                            Praveen's Space
                        </Typography>
                    </Stack>

                    <Stack direction="row" spacing={1} alignItems="center">
                        <Tooltip title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}>
                            <IconButton onClick={colorMode.toggleColorMode} color="inherit" sx={{
                                bgcolor: alpha(theme.palette.action.active, 0.05),
                                '&:hover': { bgcolor: alpha(theme.palette.action.active, 0.1) }
                            }}>
                                {isDark ? <Brightness7 fontSize="small" /> : <Brightness4 fontSize="small" />}
                            </IconButton>
                        </Tooltip>
                        <Button
                            variant="outlined"
                            onClick={handleAppNavigation}
                            sx={{
                                borderRadius: 50, px: 3, textTransform: 'none', fontWeight: 600,
                                borderColor: alpha(theme.palette.text.primary, 0.2),
                                color: 'text.primary',
                                '&:hover': {
                                    bgcolor: alpha(theme.palette.text.primary, 0.05),
                                    borderColor: 'text.primary'
                                }
                            }}
                        >
                            Log In
                        </Button>
                    </Stack>
                </Container>
            </Box>

            {/* Hero Section */}
            <Box sx={{ pt: 20, pb: 15, textAlign: 'center', position: 'relative', zIndex: 1 }}>
                <Container maxWidth="lg">
                    <Grid container spacing={0} justifyContent="center">
                        <Grid item xs={12} md={10}>
                            <Box sx={{ animation: 'parallax-float 12s ease-in-out infinite' }}>
                                <Chip
                                    label="Vision 2026: The Future is Here"
                                    sx={{
                                        mb: 4, fontWeight: 600, borderRadius: 50, px: 1, height: 32,
                                        bgcolor: isDark ? 'rgba(139, 125, 255, 0.15)' : 'rgba(0, 120, 255, 0.1)',
                                        color: isDark ? '#b4a9ff' : '#0078ff',
                                        border: `1px solid ${isDark ? 'rgba(139, 125, 255, 0.3)' : 'rgba(0, 120, 255, 0.2)'}`,
                                        backdropFilter: 'blur(8px)',
                                        boxShadow: isDark ? '0 0 20px rgba(139, 125, 255, 0.2)' : 'none'
                                    }}
                                />
                            </Box>
                            <Box sx={{ animation: 'float 8s ease-in-out infinite backwards' }}>
                                <Typography variant="h1" sx={{
                                    fontSize: { xs: '3rem', md: '5.5rem' },
                                    fontWeight: 900,
                                    letterSpacing: '-0.03em',
                                    lineHeight: 1.1,
                                    mb: 3,
                                    color: 'text.primary',
                                    textShadow: isDark ? '0 0 40px rgba(255,255,255,0.1)' : 'none'
                                }}>
                                    Beyond Limits.<br />
                                    <span className="cosmic-text">Intelligent Future.</span>
                                </Typography>
                            </Box>
                            <Typography variant="h5" sx={{
                                color: 'text.secondary',
                                fontWeight: 500,
                                maxWidth: '750px',
                                mx: 'auto',
                                mb: 6,
                                lineHeight: 1.6
                            }}>
                                Exploring the frontiers of <b>Technology, AI, IoT, and Robotics</b>.
                                Building the tools that power the next generation of efficient businesses.
                            </Typography>

                            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="center">
                                <Button
                                    variant="contained"
                                    size="large"
                                    onClick={handleAppNavigation}
                                    endIcon={<ArrowForward />}
                                    sx={{
                                        px: 4, py: 1.5,
                                        fontSize: '1rem',
                                        borderRadius: 50,
                                        bgcolor: isDark ? 'white' : 'black',
                                        color: isDark ? 'black' : 'white',
                                        boxShadow: isDark ? '0 0 20px rgba(255,255,255,0.3)' : '0 10px 30px rgba(0,0,0,0.2)',
                                        '&:hover': {
                                            bgcolor: isDark ? '#e0e0e0' : '#333',
                                            transform: 'translateY(-2px)'
                                        }
                                    }}
                                >
                                    Launch Apps
                                </Button>
                                <Button
                                    variant="outlined"
                                    size="large"
                                    href="#vision"
                                    sx={{
                                        px: 4, py: 1.5,
                                        fontSize: '1rem',
                                        borderRadius: 50,
                                        borderColor: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.2)',
                                        color: 'text.primary',
                                        '&:hover': {
                                            borderColor: 'text.primary',
                                            bgcolor: alpha(theme.palette.text.primary, 0.05)
                                        }
                                    }}
                                >
                                    Explore Vision
                                </Button>
                            </Stack>
                        </Grid>
                    </Grid>
                </Container>

                <Box sx={{
                    position: 'absolute', bottom: 40, left: '50%', transform: 'translateX(-50%)',
                    opacity: 0.5, animation: 'bounce 2s infinite', display: { xs: 'none', md: 'block' }
                }}>
                    <KeyboardArrowDown />
                </Box>
            </Box>

            {/* Vision Grid */}
            <Box id="vision" sx={{ py: 12, position: 'relative', zIndex: 1 }}>
                <Container maxWidth="lg">
                    <Grid container spacing={4}>
                        <Grid item xs={12} md={6}>
                            <ModernCard
                                isDark={isDark}
                                icon={<RocketLaunch fontSize="large" sx={{ color: '#00C6FF' }} />}
                                title="Future Tech"
                                desc="Pioneering new solutions in Artificial Intelligence and Automation."
                                gradient={isDark ? 'linear-gradient(135deg, rgba(0,198,255,0.1), transparent)' : 'linear-gradient(135deg, rgba(0,198,255,0.05), transparent)'}
                            />
                        </Grid>
                        <Grid item xs={12} md={6}>
                            <ModernCard
                                isDark={isDark}
                                icon={<PrecisionManufacturing fontSize="large" sx={{ color: '#FF0080' }} />}
                                title="IoT & Robotics"
                                desc="Bridging the physical and digital worlds for smarter environments."
                                gradient={isDark ? 'linear-gradient(135deg, rgba(255,0,128,0.1), transparent)' : 'linear-gradient(135deg, rgba(255,0,128,0.05), transparent)'}
                            />
                        </Grid>

                        <Grid item xs={12}>
                            <Paper className={isDark ? "glass-panel" : "glass-panel-light"} elevation={0} sx={{
                                mt: 2, p: { xs: 4, md: 8 }, borderRadius: 6,
                                textAlign: 'center',
                                position: 'relative',
                                overflow: 'hidden'
                            }}>
                                <Box sx={{
                                    position: 'absolute', top: 0, left: 0, right: 0, height: '4px',
                                    background: 'linear-gradient(90deg, #00C6FF, #0072FF, #FF0080)'
                                }} />

                                <Typography variant="overline" sx={{ color: '#0072FF', fontWeight: 800, letterSpacing: 1.5 }}>
                                    AVAILABLE NOW
                                </Typography>
                                <Typography variant="body1" color="text.secondary" sx={{ maxWidth: '600px', mx: 'auto', mb: 6, fontSize: '1.1rem' }}>
                                    A powerful collection of tools including AirSketch, OCR Extractor, PDF Tools, and more to supercharge your productivity today.
                                </Typography>

                                <Grid container spacing={2} justifyContent="center" mb={6}>
                                    <FeatureBadge isDark={isDark} icon={<AutoAwesome sx={{ color: '#d946ef' }} />} label="AirSketch Pro" />
                                    <FeatureBadge isDark={isDark} icon={<Speed sx={{ color: '#00f2ff' }} />} label="OCR Engine" />
                                    <FeatureBadge isDark={isDark} icon={<Bolt sx={{ color: '#f59e0b' }} />} label="Automator" />
                                    <FeatureBadge isDark={isDark} icon={<Security sx={{ color: '#22c55e' }} />} label="Secure" />
                                </Grid>

                                <Button
                                    size="large"
                                    variant="outlined"
                                    onClick={handleAppNavigation}
                                    sx={{
                                        borderRadius: 50, px: 5, py: 1.5,
                                        borderColor: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.15)',
                                        color: 'text.primary',
                                        '&:hover': {
                                            borderColor: 'text.primary',
                                            bgcolor: alpha(theme.palette.text.primary, 0.05)
                                        }
                                    }}
                                >
                                    Get Started
                                </Button>
                            </Paper>
                        </Grid>
                    </Grid>
                </Container>
            </Box>

            {/* Footer */}
            <Box sx={{ py: 6, textAlign: 'center', borderTop: `1px solid ${alpha(theme.palette.divider, 0.1)}` }}>
                <Typography variant="h6" fontWeight="800" gutterBottom sx={{ opacity: 0.9 }}>Praveen's Space</Typography>
                <Stack direction="row" spacing={3} justifyContent="center" sx={{ mb: 3, opacity: 0.7 }}>
                    <Typography variant="body2" sx={{ cursor: 'pointer', '&:hover': { color: '#0072FF' } }}>About</Typography>
                    <Typography variant="body2" sx={{ cursor: 'pointer', '&:hover': { color: '#0072FF' } }}>Contact</Typography>
                    <Typography variant="body2" sx={{ cursor: 'pointer', '&:hover': { color: '#0072FF' } }}>Privacy</Typography>
                </Stack>
                <Typography variant="caption" color="text.secondary">
                    © {new Date().getFullYear()} Praveen's Space. All rights reserved.
                </Typography>
            </Box>

            <style>
                {`
                @keyframes bounce {
                    0%, 20%, 50%, 80%, 100% {transform: translateY(0) translateX(-50%);}
                    40% {transform: translateY(-10px) translateX(-50%);}
                    60% {transform: translateY(-5px) translateX(-50%);}
                }
                `}
            </style>
        </Box >
    );
};

const ModernCard = ({ isDark, icon, title, desc, gradient }) => (
    <Paper className={isDark ? "glass-panel" : "glass-panel-light"} elevation={0} sx={{
        p: 5,
        height: '100%',
        minHeight: '280px',
        borderRadius: 6,
        background: isDark ? `${gradient}` : `${gradient}`,
        transition: 'transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275), box-shadow 0.4s',
        '&:hover': {
            transform: 'translateY(-8px) scale(1.02)',
            boxShadow: isDark ? '0 20px 40px rgba(0,242,255,0.15)' : '0 20px 40px rgba(0,120,255,0.15)',
        },
        display: 'flex', flexDirection: 'column', justifyContent: 'center'
    }}>
        <Box sx={{
            width: 60, height: 60, borderRadius: '20px',
            bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 3
        }}>
            {icon}
        </Box>
        <Typography variant="h5" fontWeight="800" gutterBottom>{title}</Typography>
        <Typography variant="body1" color="text.secondary" sx={{ lineHeight: 1.6 }}>{desc}</Typography>
    </Paper>
);

const FeatureBadge = ({ isDark, icon, label }) => (
    <Grid item>
        <Stack direction="row" alignItems="center" spacing={1.5} sx={{
            bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)',
            px: 2.5, py: 1.5, borderRadius: 3,
            border: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid rgba(0,0,0,0.05)'
        }}>
            {icon}
            <Typography variant="body2" fontWeight="700">{label}</Typography>
        </Stack>
    </Grid>
);

export default LandingPage;
