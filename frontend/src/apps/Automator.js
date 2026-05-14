import React, { useState, useEffect } from 'react';
import {
    Box, Typography, Paper, Button, TextField, Grid, Table, TableBody, TableCell,
    TableContainer, TableHead, TableRow, Chip, IconButton, Dialog, DialogTitle,
    DialogContent, DialogActions, FormControl, InputLabel, Select, MenuItem,
    Alert, Tabs, Tab, Tooltip, Stack, CircularProgress, InputAdornment
} from '@mui/material';
import {
    Add as AddIcon, Delete as DeleteIcon, Refresh as RefreshIcon,
    Settings as SettingsIcon, PlayArrow as PlayIcon, Schedule as ScheduleIcon,
    Public as WebIcon, History as HistoryIcon, Close as CloseIcon,
    Search as SearchIcon, Check as CheckIcon
} from '@mui/icons-material';

const defaultJobState = {
    name: '', url: '', method: 'GET', headers: [{ key: '', value: '' }], body: '',
    trigger_type: 'interval', trigger_value: '60'
};

const Automator = () => {
    const [jobs, setJobs] = useState([]);
    const [logs, setLogs] = useState([]);
    const [openDialog, setOpenDialog] = useState(false);
    const [loading, setLoading] = useState(false);
    const [triggeringId, setTriggeringId] = useState(null);
    const [error, setError] = useState('');
    const [tabValue, setTabValue] = useState(0);
    const [jobSearch, setJobSearch] = useState('');

    // Schedule UI State (for friendly interval selection)
    const [intervalNum, setIntervalNum] = useState(1);
    const [intervalUnit, setIntervalUnit] = useState('minutes');

    // Logs Modal State
    const [logModalOpen, setLogModalOpen] = useState(false);
    const [selectedJobName, setSelectedJobName] = useState('');

    const [newJob, setNewJob] = useState(defaultJobState);
    const [saved, setSaved] = useState(false);

    const fetchJobs = async () => {
        try {
            const res = await fetch('/api/scheduler/jobs');
            if (res.ok) {
                const data = await res.json();
                setJobs(data.jobs || []);
            }
        } catch (e) { console.error("Failed to fetch jobs", e); }
    };

    const fetchLogs = async () => {
        try {
            const res = await fetch('/api/scheduler/logs');
            if (res.ok) {
                const data = await res.json();
                setLogs(data.logs || []);
            }
        } catch (e) { console.error("Failed to fetch logs", e); }
    };

    useEffect(() => {
        fetchJobs();
        fetchLogs();
        const interval = setInterval(fetchLogs, 20000);
        return () => clearInterval(interval);
    }, []);

    // Helper: Translate triggers to human-readable text
    const getHumanSchedule = (type, value) => {
        if (type === 'interval') {
            const sec = parseInt(value);
            if (sec >= 86400 && sec % 86400 === 0) return `Every ${sec / 86400} day(s)`;
            if (sec >= 3600 && sec % 3600 === 0) return `Every ${sec / 3600} hour(s)`;
            if (sec >= 60 && sec % 60 === 0) return `Every ${sec / 60} min(s)`;
            return `Every ${sec} sec(s)`;
        }
        if (type === 'cron') {
            const parts = value.split(' ');
            if (parts.length === 5 && value.endsWith('* * *')) {
                return `Daily at ${parts[1].padStart(2, '0')}:${parts[0].padStart(2, '0')}`;
            }
            return `Cron: ${value}`;
        }
        if (type === 'date') return `Once: ${new Date(value).toLocaleString()}`;
        return value;
    };

    const handleRunNow = async (jobId) => {
        setTriggeringId(jobId);
        try {
            const res = await fetch(`/api/scheduler/jobs/${jobId}/run`, { method: 'POST' });
            if (res.ok) {
                setTimeout(() => {
                    fetchLogs();
                    setTriggeringId(null);
                }, 1500);
            }
        } catch (e) {
            console.error("Manual trigger failed", e);
            setTriggeringId(null);
        }
    };

    const handleCreateJob = async () => {
        if (!newJob.name || !newJob.url) {
            setError("Name and URL are required");
            return;
        }

        setLoading(true);
        setError('');
        try {
            // 1. Format headers from array back to object
            const formattedHeaders = {};
            newJob.headers.forEach(h => {
                if (h.key.trim()) formattedHeaders[h.key.trim()] = h.value;
            });

            // 2. Format interval back to seconds for backend
            let finalTriggerValue = newJob.trigger_value;
            if (newJob.trigger_type === 'interval') {
                let multiplier = 1;
                if (intervalUnit === 'minutes') multiplier = 60;
                if (intervalUnit === 'hours') multiplier = 3600;
                if (intervalUnit === 'days') multiplier = 86400;
                finalTriggerValue = (intervalNum * multiplier).toString();
            }

            const payload = {
                ...newJob,
                headers: JSON.stringify(formattedHeaders),
                trigger_value: finalTriggerValue
            };

            const method = newJob.id ? 'PUT' : 'POST';
            const endpoint = newJob.id ? `/api/scheduler/jobs/${newJob.id}` : '/api/scheduler/jobs';

            const res = await fetch(endpoint, {
                method: method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                setSaved(true);
                setTimeout(() => {
                    setSaved(false);
                    setOpenDialog(false);
                }, 1000);
                fetchJobs();
                setNewJob(defaultJobState);
                setTabValue(0);
            } else {
                const data = await res.json();
                setError(data.detail || 'Failed to save job');
            }
        } catch (e) { setError(e.message); }
        finally { setLoading(false); }
    };

    const handleDeleteJob = async (jobId) => {
        if (!window.confirm("Are you sure you want to delete this task?")) return;
        try {
            const res = await fetch(`/api/scheduler/jobs/${jobId}`, { method: 'DELETE' });
            if (res.ok) fetchJobs();
        } catch (e) { console.error(e); }
    };

    const handleEditJob = (job) => {
        // Parse headers from dict to array for UI
        let parsedHeaders = [{ key: '', value: '' }];
        if (job.headers) {
            let hObj = job.headers;
            if (typeof hObj === 'string') {
                try { hObj = JSON.parse(hObj); } catch (e) { hObj = {}; }
            }
            if (Object.keys(hObj).length > 0) {
                parsedHeaders = Object.entries(hObj).map(([k, v]) => ({ key: k, value: v }));
            }
        }

        // Parse interval to friendly UI (sec, min, hr, day)
        let num = 1;
        let unit = 'minutes';
        if (job.trigger_type === 'interval') {
            const totalSec = parseInt(job.trigger_value) || 60;
            if (totalSec >= 86400 && totalSec % 86400 === 0) { num = totalSec / 86400; unit = 'days'; }
            else if (totalSec >= 3600 && totalSec % 3600 === 0) { num = totalSec / 3600; unit = 'hours'; }
            else if (totalSec >= 60 && totalSec % 60 === 0) { num = totalSec / 60; unit = 'minutes'; }
            else { num = totalSec; unit = 'seconds'; }
        }

        setIntervalNum(num);
        setIntervalUnit(unit);
        setNewJob({ ...job, headers: parsedHeaders });
        setOpenDialog(true);
    };

    const openLogsModal = (jobName) => {
        setSelectedJobName(jobName);
        setLogModalOpen(true);
    };

    // Header Management Functions
    const updateHeader = (index, field, value) => {
        const newH = [...newJob.headers];
        newH[index][field] = value;
        setNewJob({ ...newJob, headers: newH });
    };
    const addHeader = () => setNewJob({ ...newJob, headers: [...newJob.headers, { key: '', value: '' }] });
    const removeHeader = (index) => {
        const newH = newJob.headers.filter((_, i) => i !== index);
        setNewJob({ ...newJob, headers: newH.length ? newH : [{ key: '', value: '' }] });
    };

    const JobRow = ({ job }) => {
        const jobLogs = logs.filter(l => l.job_name === job.name);
        const lastLog = jobLogs[0];
        const statusColor = lastLog ? (lastLog.status_code >= 200 && lastLog.status_code < 300 ? 'success' : 'error') : 'default';

        return (
            <TableRow hover sx={{ '& > *': { borderBottom: 'unset' } }}>
                <TableCell>
                    <Typography variant="body2" fontWeight="700">{job.name}</Typography>
                    <Typography variant="caption" color="text.secondary" display="block">
                        {job.method} • {job.url.length > 50 ? job.url.substring(0, 50) + '...' : job.url}
                    </Typography>
                </TableCell>
                <TableCell>
                    <Stack direction="row" alignItems="center" spacing={1}>
                        <Box sx={{
                            width: 10, height: 10, borderRadius: '50%',
                            bgcolor: `${statusColor}.main`,
                            boxShadow: lastLog ? `0 0 8px ${statusColor === 'success' ? '#4caf50' : '#f44336'}` : 'none'
                        }} />
                        <Typography variant="caption" fontWeight="600" sx={{ textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                            {lastLog ? (statusColor === 'success' ? 'Healthy' : 'Error') : 'Idle'}
                        </Typography>
                    </Stack>
                </TableCell>
                <TableCell>
                    <Chip
                        label={getHumanSchedule(job.trigger_type, job.trigger_value)}
                        size="small"
                        variant="outlined"
                        icon={<ScheduleIcon sx={{ fontSize: '12px !important' }} />}
                        sx={{ fontSize: '0.7rem' }}
                    />
                </TableCell>
                <TableCell>
                    <Typography variant="caption" sx={{ fontFamily: 'monospace', color: 'text.secondary' }}>
                        {job.next_run_time ? new Date(job.next_run_time).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : 'Paused'}
                    </Typography>
                </TableCell>
                <TableCell align="right">
                    <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                        <Tooltip title="Run Now">
                            <IconButton
                                size="small" color="primary"
                                onClick={() => handleRunNow(job.id)}
                                disabled={triggeringId === job.id}
                            >
                                {triggeringId === job.id ? <CircularProgress size={18} /> : <PlayIcon fontSize="small" />}
                            </IconButton>
                        </Tooltip>
                        <Tooltip title="View Logs">
                            <IconButton size="small" color="secondary" onClick={() => openLogsModal(job.name)}>
                                <HistoryIcon fontSize="small" />
                            </IconButton>
                        </Tooltip>
                        <Tooltip title="Edit Job">
                            <IconButton size="small" onClick={() => handleEditJob(job)}>
                                <SettingsIcon fontSize="small" />
                            </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete Job">
                            <IconButton size="small" color="error" onClick={() => handleDeleteJob(job.id)}>
                                <DeleteIcon fontSize="small" />
                            </IconButton>
                        </Tooltip>
                    </Stack>
                </TableCell>
            </TableRow>
        );
    };

    return (
        <Box sx={{ maxWidth: 1400, mx: 'auto', p: { xs: 2, md: 4 } }}>
            {/* Page Header */}
            <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
                <Box sx={{ flex: 1 }}>
                    {/* Header Removed */}
                    <Typography variant="body2" color="text.secondary">Orchestrate and monitor your scheduled API tasks.</Typography>
                </Box>
                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                    <TextField
                        size="small"
                        placeholder="Search jobs…"
                        value={jobSearch}
                        onChange={e => setJobSearch(e.target.value)}
                        InputProps={{
                            startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" color="action" /></InputAdornment>,
                            sx: { borderRadius: 2 }
                        }}
                        sx={{ width: 200 }}
                    />
                    <Button variant="outlined" startIcon={<RefreshIcon />} onClick={() => { fetchJobs(); fetchLogs(); }}>Refresh</Button>
                    <Button variant="contained" startIcon={<AddIcon />} onClick={() => {
                        setNewJob(defaultJobState);
                        setIntervalNum(1);
                        setIntervalUnit('minutes');
                        setOpenDialog(true);
                        setTabValue(0);
                    }}>
                        New Automation
                    </Button>
                </Stack>
            </Box>

            {/* Task Table */}
            <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3 }}>
                <Table>
                    <TableHead sx={{ bgcolor: 'action.hover' }}>
                        <TableRow>
                            <TableCell sx={{ fontWeight: 700 }}>Task & Endpoint</TableCell>
                            <TableCell sx={{ fontWeight: 700 }}>Health</TableCell>
                            <TableCell sx={{ fontWeight: 700 }}>Schedule</TableCell>
                            <TableCell sx={{ fontWeight: 700 }}>Next Run</TableCell>
                            <TableCell align="right" sx={{ fontWeight: 700 }}>Actions</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {jobs.length === 0 ? (
                            <TableRow><TableCell colSpan={5} align="center" sx={{ py: 10 }}>
                                <Typography color="text.secondary">No automations configured. Create one to get started.</Typography>
                            </TableCell></TableRow>
                        ) : (
                            jobs
                                .filter(j => !jobSearch || j.name.toLowerCase().includes(jobSearch.toLowerCase()))
                                .map((job) => <JobRow key={job.id} job={job} />)
                        )}
                    </TableBody>
                </Table>
            </TableContainer>

            {/* Creation/Edit Dialog */}
            <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
                <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    {newJob.id ? 'Edit Automation' : 'Create Automation'}
                    <IconButton onClick={() => setOpenDialog(false)} size="small"><CloseIcon /></IconButton>
                </DialogTitle>
                <DialogContent dividers>
                    {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

                    <Tabs value={tabValue} onChange={(e, v) => setTabValue(v)} sx={{ mb: 3 }} centered variant="fullWidth">
                        <Tab icon={<WebIcon />} label="Request" />
                        <Tab icon={<ScheduleIcon />} label="Schedule" />
                    </Tabs>

                    {tabValue === 0 && (
                        <Stack spacing={3}>
                            <TextField fullWidth label="Automation Name" placeholder="e.g. Sync Customer Data" value={newJob.name} onChange={(e) => setNewJob({ ...newJob, name: e.target.value })} />
                            <Grid container spacing={1}>
                                <Grid item xs={3}>
                                    <FormControl fullWidth>
                                        <InputLabel>Method</InputLabel>
                                        <Select value={newJob.method} label="Method" onChange={(e) => setNewJob({ ...newJob, method: e.target.value })}>
                                            <MenuItem value="GET">GET</MenuItem>
                                            <MenuItem value="POST">POST</MenuItem>
                                            <MenuItem value="PUT">PUT</MenuItem>
                                            <MenuItem value="DELETE">DELETE</MenuItem>
                                        </Select>
                                    </FormControl>
                                </Grid>
                                <Grid item xs={9}>
                                    <TextField fullWidth label="URL" placeholder="https://api.service.com/v1/..." value={newJob.url} onChange={(e) => setNewJob({ ...newJob, url: e.target.value })} />
                                </Grid>
                            </Grid>

                            {/* Postman-Style Headers */}
                            <Box>
                                <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>Headers</Typography>
                                {newJob.headers.map((h, i) => (
                                    <Stack direction="row" spacing={1} sx={{ mb: 1 }} key={i}>
                                        <TextField size="small" placeholder="Key (e.g. Authorization)" value={h.key} onChange={(e) => updateHeader(i, 'key', e.target.value)} sx={{ flex: 1 }} />
                                        <TextField size="small" placeholder="Value (e.g. Bearer token)" value={h.value} onChange={(e) => updateHeader(i, 'value', e.target.value)} sx={{ flex: 2 }} />
                                        <IconButton size="small" color="error" onClick={() => removeHeader(i)}><DeleteIcon fontSize="small" /></IconButton>
                                    </Stack>
                                ))}
                                <Button size="small" startIcon={<AddIcon />} onClick={addHeader}>Add Header</Button>
                            </Box>

                            <TextField fullWidth multiline rows={4} label="Body (Optional)" placeholder='{"key": "value"}' value={newJob.body} onChange={(e) => setNewJob({ ...newJob, body: e.target.value })} />
                        </Stack>
                    )}

                    {tabValue === 1 && (
                        <Stack spacing={3}>
                            <FormControl fullWidth>
                                <InputLabel>Trigger Mode</InputLabel>
                                <Select value={newJob.trigger_type || 'interval'} label="Trigger Mode" onChange={(e) => setNewJob({ ...newJob, trigger_type: e.target.value })}>
                                    <MenuItem value="interval">Recurring Interval</MenuItem>
                                    <MenuItem value="daily">Daily at Fixed Time</MenuItem>
                                    <MenuItem value="cron">Cron Expression</MenuItem>
                                </Select>
                            </FormControl>

                            {newJob.trigger_type === 'interval' && (
                                <Stack direction="row" spacing={2} alignItems="center">
                                    <Typography color="text.secondary">Every</Typography>
                                    <TextField
                                        type="number" size="small" value={intervalNum}
                                        onChange={(e) => setIntervalNum(e.target.value)}
                                        sx={{ width: 100 }}
                                    />
                                    <FormControl size="small" sx={{ width: 150 }}>
                                        <Select value={intervalUnit} onChange={(e) => setIntervalUnit(e.target.value)}>
                                            <MenuItem value="seconds">Seconds</MenuItem>
                                            <MenuItem value="minutes">Minutes</MenuItem>
                                            <MenuItem value="hours">Hours</MenuItem>
                                            <MenuItem value="days">Days</MenuItem>
                                        </Select>
                                    </FormControl>
                                </Stack>
                            )}

                            {newJob.trigger_type === 'cron' && (
                                <TextField fullWidth label="Cron Expression" placeholder="* * * * *" value={newJob.trigger_value} onChange={(e) => setNewJob({ ...newJob, trigger_value: e.target.value })} />
                            )}

                            {newJob.trigger_type === 'daily' && (
                                <TextField fullWidth type="time" label="Daily Run Time" InputLabelProps={{ shrink: true }} onChange={(e) => {
                                    const [h, m] = e.target.value.split(':');
                                    setNewJob({ ...newJob, trigger_type: 'cron', trigger_value: `${m} ${h} * * *` });
                                }} />
                            )}
                        </Stack>
                    )}
                </DialogContent>
                <DialogActions sx={{ p: 2.5 }}>
                    <Button onClick={() => setOpenDialog(false)}>Cancel</Button>
                    <Button variant="contained" onClick={saved ? undefined : handleCreateJob} disabled={loading} sx={{ px: 4 }} startIcon={saved ? <CheckIcon sx={{ color: '#4caf50' }} /> : null}>
                        {loading ? 'Saving...' : saved ? 'Saved' : 'Save Configuration'}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Logs Modal */}
            <Dialog open={logModalOpen} onClose={() => setLogModalOpen(false)} maxWidth="md" fullWidth>
                <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <HistoryIcon color="secondary" />
                        <Typography variant="h6">Run History: {selectedJobName}</Typography>
                    </Box>
                    <IconButton onClick={() => setLogModalOpen(false)} size="small"><CloseIcon /></IconButton>
                </DialogTitle>
                <DialogContent dividers sx={{ p: 0 }}>
                    <Table size="small">
                        <TableHead sx={{ bgcolor: 'action.hover' }}>
                            <TableRow>
                                <TableCell sx={{ fontWeight: 800 }}>Timestamp</TableCell>
                                <TableCell sx={{ fontWeight: 800 }}>Status</TableCell>
                                <TableCell sx={{ fontWeight: 800 }}>Result/Message</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {logs.filter(l => l.job_name === selectedJobName).length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={3} align="center" sx={{ py: 4 }}>
                                        <Typography variant="body2" color="text.secondary">No execution logs available for this task.</Typography>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                logs.filter(l => l.job_name === selectedJobName).slice(0, 20).map((log, i) => (
                                    <TableRow key={i}>
                                        <TableCell sx={{ fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                                            {new Date(log.timestamp).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                        </TableCell>
                                        <TableCell>
                                            <Chip
                                                label={log.status_code || "FAIL"} size="small"
                                                color={log.status_code < 300 ? "success" : "error"}
                                                sx={{ height: 20, fontSize: '0.7rem', fontWeight: 700 }}
                                            />
                                        </TableCell>
                                        <TableCell sx={{ maxWidth: 400 }}>
                                            <Typography variant="caption" sx={{ fontFamily: 'monospace', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                {log.error_message || log.response_body || 'Execution successful'}
                                            </Typography>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setLogModalOpen(false)}>Close</Button>
                </DialogActions>
            </Dialog>

        </Box>
    );
};

export default Automator;