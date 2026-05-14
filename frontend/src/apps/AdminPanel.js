import React, { useState, useEffect, useContext } from 'react';
import {
    Box, Typography, Paper, Tabs, Tab, Button, TextField,
    Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
    IconButton, Checkbox, FormControlLabel, Select, MenuItem, InputLabel, 
    FormControl, Chip, Stack, Alert, Card, CardContent, Divider, Grid, Avatar
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import PeopleIcon from '@mui/icons-material/People';
import GroupWorkIcon from '@mui/icons-material/GroupWork';
import SecurityIcon from '@mui/icons-material/Security';
import AssignmentIndIcon from '@mui/icons-material/AssignmentInd';
import EnhancedEncryptionIcon from '@mui/icons-material/EnhancedEncryption';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';

import { UserContext } from '../App';
import { APPS_CONFIG } from '../config/apps';

function TabPanel(props) {
    const { children, value, index, ...other } = props;
    return (
        <div role="tabpanel" hidden={value !== index} {...other}>
            {value === index && (
                <Box sx={{ animation: 'fadeIn 0.5s ease-in-out' }}>
                    {children}
                </Box>
            )}
        </div>
    );
}

export default function AdminPanel() {
    const userContext = useContext(UserContext);
    const [tab, setTab] = useState(0);

    const [users, setUsers] = useState([]);
    const [groups, setGroups] = useState([]);
    const [permissions, setPermissions] = useState([]);

    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    // Forms limits
    const [newUser, setNewUser] = useState({ username: '', password: '', is_admin: false });
    const [newGroup, setNewGroup] = useState('');

    const [groupAssign, setGroupAssign] = useState({ userId: '', groupIds: [] });
    const [permAssign, setPermAssign] = useState({ entityType: 'user', entityId: '', appName: '' });

    const fetchUsers = async () => {
        try {
            const res = await fetch('/api/admin/users', { headers: getHeaders() });
            if (res.ok) setUsers(await res.json());
        } catch (e) { console.error(e); }
    };

    const fetchGroups = async () => {
        try {
            const res = await fetch('/api/admin/groups', { headers: getHeaders() });
            if (res.ok) setGroups(await res.json());
        } catch (e) { console.error(e); }
    };

    const fetchPermissions = async () => {
        try {
            const res = await fetch('/api/admin/permissions', { headers: getHeaders() });
            if (res.ok) setPermissions(await res.json());
        } catch (e) { console.error(e); }
    };

    const getHeaders = () => {
        return {
            'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
            'Content-Type': 'application/json'
        };
    };

    useEffect(() => {
        if (userContext?.is_admin) {
            fetchUsers();
            fetchGroups();
            fetchPermissions();
        }
    }, [userContext]);

    const handleMessage = (msg, type = 'success') => {
        if (type === 'success') { setSuccess(msg); setError(''); }
        else { setError(msg); setSuccess(''); }
        setTimeout(() => { setSuccess(''); setError(''); }, 4000);
    };

    // User Actions
    const handleCreateUser = async () => {
        if (!newUser.username || !newUser.password) return handleMessage('Fill all fields', 'error');
        const res = await fetch('/api/admin/users', {
            method: 'POST', body: JSON.stringify(newUser), headers: getHeaders()
        });
        if (res.ok) { handleMessage('User created successfully'); fetchUsers(); setNewUser({ username: '', password: '', is_admin: false }); }
        else handleMessage('Error creating user', 'error');
    };

    const handleDeleteUser = async (id) => {
        const res = await fetch(`/api/admin/users/${id}`, { method: 'DELETE', headers: getHeaders() });
        if (res.ok) { handleMessage('User deleted successfully'); fetchUsers(); }
        else handleMessage('Error deleting user', 'error');
    };

    // Group Actions
    const handleCreateGroup = async () => {
        if (!newGroup) return handleMessage('Group name required', 'error');
        const res = await fetch('/api/admin/groups', {
            method: 'POST', body: JSON.stringify({ name: newGroup }), headers: getHeaders()
        });
        if (res.ok) { handleMessage('Group created successfully'); fetchGroups(); setNewGroup(''); }
        else handleMessage('Error creating group', 'error');
    };

    const handleDeleteGroup = async (id) => {
        const res = await fetch(`/api/admin/groups/${id}`, { method: 'DELETE', headers: getHeaders() });
        if (res.ok) { handleMessage('Group deleted successfully'); fetchGroups(); }
        else handleMessage('Error deleting group', 'error');
    };

    // Assignment Actions
    const handleAssignGroup = async () => {
        if (!groupAssign.userId || groupAssign.groupIds.length === 0) return handleMessage('Select user and groups', 'error');
        const res = await fetch(`/api/admin/users/${groupAssign.userId}/groups`, {
            method: 'POST', body: JSON.stringify({ group_ids: groupAssign.groupIds }), headers: getHeaders()
        });
        if (res.ok) { handleMessage('Groups assigned successfully'); fetchUsers(); }
        else handleMessage('Error assigning groups', 'error');
    };

    const handleAddPermission = async () => {
        if (!permAssign.entityId || !permAssign.appName) return handleMessage('Fill all fields', 'error');
        const updatedPerms = [...permissions.map(p => ({ entity_type: p.entity_type, entity_id: p.entity_id, app_name: p.app_name })),
        { entity_type: permAssign.entityType, entity_id: parseInt(permAssign.entityId), app_name: permAssign.appName }];

        const res = await fetch('/api/admin/permissions', {
            method: 'POST', body: JSON.stringify(updatedPerms), headers: getHeaders()
        });
        if (res.ok) { handleMessage('Permission added successfully'); fetchPermissions(); }
        else handleMessage('Error adding permission', 'error');
    };

    const handleDeletePermission = async (perm) => {
        const updatedPerms = permissions
            .filter(p => !(p.entity_type === perm.entity_type && p.entity_id === perm.entity_id && p.app_name === perm.app_name))
            .map(p => ({ entity_type: p.entity_type, entity_id: p.entity_id, app_name: p.app_name }));

        const res = await fetch('/api/admin/permissions', {
            method: 'POST', body: JSON.stringify(updatedPerms), headers: getHeaders()
        });
        if (res.ok) { handleMessage('Permission removed successfully'); fetchPermissions(); }
        else handleMessage('Error removing permission', 'error');
    };

    if (!userContext?.is_admin) {
        return (
            <Box p={6} display="flex" justifyContent="center">
                <Card sx={{ maxWidth: 500, p: 3, textAlign: 'center', bgcolor: 'error.light', color: 'error.contrastText' }}>
                    <EnhancedEncryptionIcon sx={{ fontSize: 60, mb: 2 }} />
                    <Typography variant="h5" fontWeight="bold">Access Denied</Typography>
                    <Typography sx={{ mt: 1 }}>You must be a global administrator to view this area.</Typography>
                </Card>
            </Box>
        );
    }

    const StatCard = ({ title, value, icon, color }) => (
        <Card elevation={0} sx={{
            border: '1px solid', borderColor: 'divider', borderRadius: 3,
            background: 'linear-gradient(145deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0) 100%)',
            boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
        }}>
            <CardContent sx={{ display: 'flex', alignItems: 'center', p: 3 }}>
                <Avatar sx={{ bgcolor: `${color}1A`, color: color, width: 56, height: 56, mr: 3 }}>
                    {icon}
                </Avatar>
                <Box>
                    <Typography variant="subtitle2" color="text.secondary" fontWeight="700" textTransform="uppercase">{title}</Typography>
                    <Typography variant="h4" fontWeight="800" color="text.primary">{value}</Typography>
                </Box>
            </CardContent>
        </Card>
    );

    return (
        <Box sx={{ maxWidth: 1400, mx: 'auto', p: { xs: 1, md: 3 } }}>

            {/* Metrics Dashboard */}
            <Grid container spacing={3} sx={{ mb: 4 }}>
                <Grid item xs={12} md={4}>
                    <StatCard title="Total Users" value={users.length} icon={<PeopleIcon fontSize="large" />} color="#2196f3" />
                </Grid>
                <Grid item xs={12} md={4}>
                    <StatCard title="Total Groups" value={groups.length} icon={<GroupWorkIcon fontSize="large" />} color="#9c27b0" />
                </Grid>
                <Grid item xs={12} md={4}>
                    <StatCard title="Active Policies" value={permissions.length} icon={<SecurityIcon fontSize="large" />} color="#00bcd4" />
                </Grid>
            </Grid>

            {(error || success) && (
                <Alert severity={error ? "error" : "success"} sx={{ mb: 4, borderRadius: 2 }}>
                    {error || success}
                </Alert>
            )}

            <Card elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3, mb: 4, overflow: 'hidden' }}>
                <Tabs value={tab} onChange={(e, v) => setTab(v)} variant="scrollable" scrollButtons="auto"
                    sx={{
                        borderBottom: 1, borderColor: 'divider',
                        '& .MuiTab-root': { py: 2.5, px: 3, textTransform: 'none', fontWeight: 600, fontSize: '0.95rem' }
                    }}>
                    <Tab icon={<PeopleIcon sx={{ mr: 1, mb: 0 }} fontSize="small" />} iconPosition="start" label="User Management" />
                    <Tab icon={<GroupWorkIcon sx={{ mr: 1, mb: 0 }} fontSize="small" />} iconPosition="start" label="Group Management" />
                    <Tab icon={<AssignmentIndIcon sx={{ mr: 1, mb: 0 }} fontSize="small" />} iconPosition="start" label="Group Assignments" />
                    <Tab icon={<SecurityIcon sx={{ mr: 1, mb: 0 }} fontSize="small" />} iconPosition="start" label="RBAC / Permissions" />
                </Tabs>


                {/* 1. User Management */}
                <TabPanel value={tab} index={0}>
                    <Box sx={{ mb: 4, p: 3, bgcolor: 'background.default', borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                        <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                            <VerifiedUserIcon color="primary" /> Create New User
                        </Typography>
                        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems="center">
                            <TextField size="small" label="Username" fullWidth value={newUser.username} onChange={e => setNewUser({ ...newUser, username: e.target.value })} />
                            <TextField size="small" type="password" label="Password" fullWidth value={newUser.password} onChange={e => setNewUser({ ...newUser, password: e.target.value })} />
                            <FormControlLabel control={<Checkbox checked={newUser.is_admin} onChange={e => setNewUser({ ...newUser, is_admin: e.target.checked })} />} label={<Typography fontWeight="600" color="error.main">Global Admin</Typography>} sx={{ minWidth: 150 }} />
                            <Button variant="contained" size="large" onClick={handleCreateUser} sx={{ minWidth: 150, py: 1 }}>Create User</Button>
                        </Stack>
                    </Box>

                    <Box sx={{ px: 2, pb: 2 }}>
                        <TableContainer component={Box} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
                            <Table size="medium">
                            <TableHead sx={{ bgcolor: 'background.default' }}>
                                <TableRow>
                                    <TableCell><strong>ID</strong></TableCell>
                                    <TableCell><strong>Username</strong></TableCell>
                                    <TableCell><strong>Role</strong></TableCell>
                                    <TableCell><strong>Assigned Groups</strong></TableCell>
                                    <TableCell align="right"><strong>Actions</strong></TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {users.map((row) => (
                                    <TableRow key={row.id} hover>
                                        <TableCell sx={{ color: 'text.secondary' }}>#{row.id}</TableCell>
                                        <TableCell sx={{ fontWeight: 600 }}>{row.username}</TableCell>
                                        <TableCell>
                                            {row.is_admin ? <Chip label="Global Admin" color="error" size="small" sx={{ fontWeight: 'bold' }} /> : <Chip label="Standard User" color="default" size="small" />}
                                        </TableCell>
                                        <TableCell>
                                            <Stack direction="row" spacing={1} flexWrap="wrap">
                                                {row.groups?.length > 0 ? row.groups.map(g => <Chip key={g} label={g} size="small" variant="outlined" sx={{ m: 0.5 }} />) : <Typography variant="body2" color="text.secondary">No groups</Typography>}
                                            </Stack>
                                        </TableCell>
                                        <TableCell align="right">
                                            <IconButton size="small" color="error" disabled={row.username === 'admin'} onClick={() => handleDeleteUser(row.id)}>
                                                <DeleteIcon />
                                            </IconButton>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                        </TableContainer>
                    </Box>
                </TabPanel>

                {/* 2. Group Management */}
                <TabPanel value={tab} index={1}>
                    <Box sx={{ mb: 4, p: 3, bgcolor: 'background.default', borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                        <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                            <GroupWorkIcon color="primary" /> Create New Group
                        </Typography>
                        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
                            <TextField size="small" fullWidth label="Group Name" value={newGroup} onChange={e => setNewGroup(e.target.value)} />
                            <Button variant="contained" size="large" onClick={handleCreateGroup} sx={{ minWidth: 150 }}>Create Group</Button>
                        </Stack>
                    </Box>

                    <Box sx={{ px: 2, pb: 2 }}>
                        <TableContainer component={Box} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, maxWidth: 600 }}>
                            <Table size="medium">
                            <TableHead sx={{ bgcolor: 'background.default' }}>
                                <TableRow>
                                    <TableCell><strong>ID</strong></TableCell>
                                    <TableCell><strong>Group Name</strong></TableCell>
                                    <TableCell align="right"><strong>Actions</strong></TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {groups.map((row) => (
                                    <TableRow key={row.id} hover>
                                        <TableCell sx={{ color: 'text.secondary' }}>#{row.id}</TableCell>
                                        <TableCell sx={{ fontWeight: 600 }}>{row.name}</TableCell>
                                        <TableCell align="right">
                                            <IconButton size="small" color="error" onClick={() => handleDeleteGroup(row.id)}><DeleteIcon /></IconButton>
                                        </TableCell>
                                    </TableRow>
                                ))}
                                {groups.length === 0 && (
                                    <TableRow><TableCell colSpan={3} align="center" sx={{ py: 3, color: 'text.secondary' }}>No groups found</TableCell></TableRow>
                                )}
                            </TableBody>
                        </Table>
                        </TableContainer>
                    </Box>
                </TabPanel>

                {/* 3. Group Assignment */}
                <TabPanel value={tab} index={2}>
                    <Grid container spacing={3}>
                        <Grid item xs={12} md={6}>
                            <Box sx={{ p: 3, bgcolor: 'background.default', borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                                <Typography variant="h6" sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <AssignmentIndIcon color="primary" /> Assign Groups to Member
                                </Typography>
                                <Stack spacing={3}>
                                    <FormControl fullWidth size="small">
                                        <InputLabel>Target User</InputLabel>
                                        <Select value={groupAssign.userId} label="Target User" onChange={e => setGroupAssign({ ...groupAssign, userId: e.target.value })}>
                                            {users.map(u => <MenuItem key={u.id} value={u.id}>{u.username}</MenuItem>)}
                                        </Select>
                                    </FormControl>

                                    <FormControl fullWidth size="small">
                                        <InputLabel>Select Groups</InputLabel>
                                        <Select multiple value={groupAssign.groupIds} label="Select Groups" onChange={e => setGroupAssign({ ...groupAssign, groupIds: e.target.value })}
                                            renderValue={(selected) => (
                                                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                                                  {selected.map((value) => (
                                                    <Chip key={value} label={groups.find(g => g.id === value)?.name || value} size="small" />
                                                  ))}
                                                </Box>
                                              )}
                                        >
                                            {groups.map(g => <MenuItem key={g.id} value={g.id}>{g.name}</MenuItem>)}
                                        </Select>
                                    </FormControl>
                                    
                                    <Button variant="contained" size="large" onClick={handleAssignGroup} fullWidth>Apply Assignments</Button>
                                    <Alert severity="info" sx={{ mt: 2 }}>This action fully replaces the user's current group associations.</Alert>
                                </Stack>
                            </Box>
                        </Grid>
                    </Grid>
                </TabPanel>

                {/* 4. RBAC / Permissions */}
                <TabPanel value={tab} index={3}>
                    <Box sx={{ mb: 4, p: 3, bgcolor: 'background.default', borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                        <Typography variant="h6" sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
                            <SecurityIcon color="primary" /> Grant App Access Policy
                        </Typography>
                        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems="center">
                            <FormControl fullWidth size="small" sx={{ minWidth: 150 }}>
                                <InputLabel>Entity Type</InputLabel>
                                <Select value={permAssign.entityType} label="Entity Type" onChange={e => setPermAssign({ ...permAssign, entityType: e.target.value, entityId: '' })}>
                                    <MenuItem value="user">User</MenuItem>
                                    <MenuItem value="group">Group</MenuItem>
                                </Select>
                            </FormControl>

                            <FormControl fullWidth size="small" sx={{ minWidth: 200 }}>
                                <InputLabel>Entity Selection</InputLabel>
                                <Select value={permAssign.entityId} label="Entity Selection" onChange={e => setPermAssign({ ...permAssign, entityId: e.target.value })}>
                                    {permAssign.entityType === 'user'
                                        ? users.map(u => <MenuItem key={u.id} value={u.id}>{u.username}</MenuItem>)
                                        : groups.map(g => <MenuItem key={g.id} value={g.id}>{g.name}</MenuItem>)
                                    }
                                </Select>
                            </FormControl>

                            <FormControl fullWidth size="small" sx={{ minWidth: 200 }}>
                                <InputLabel>App Application</InputLabel>
                                <Select value={permAssign.appName} label="App Application" onChange={e => setPermAssign({ ...permAssign, appName: e.target.value })}>
                                    <MenuItem value="*"><Typography fontWeight="700" color="primary">* Complete Suite Access</Typography></MenuItem>
                                    {APPS_CONFIG.map(a => <MenuItem key={a.id} value={a.id}>{a.label}</MenuItem>)}
                                </Select>
                            </FormControl>

                            <Button variant="contained" size="large" onClick={handleAddPermission} sx={{ minWidth: 180, py: 1 }}>Grant Policy</Button>
                        </Stack>
                    </Box>

                    <Box sx={{ px: 2, pb: 2 }}>
                        <Typography variant="h6" sx={{ mb: 2 }}>Active IAM Policies</Typography>
                        <TableContainer component={Box} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
                            <Table size="medium">
                            <TableHead sx={{ bgcolor: 'background.default' }}>
                                <TableRow>
                                    <TableCell><strong>Principal Type</strong></TableCell>
                                    <TableCell><strong>Principal Name</strong></TableCell>
                                    <TableCell><strong>Allowed Resource (App)</strong></TableCell>
                                    <TableCell align="right"><strong>Revoke</strong></TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {permissions.map((p, i) => {
                                    const targetName = p.entity_type === 'user'
                                        ? users.find(u => u.id === p.entity_id)?.username || 'Unknown User'
                                        : groups.find(g => g.id === p.entity_id)?.name || 'Unknown Group';
                                    return (
                                        <TableRow key={i} hover>
                                            <TableCell>
                                                <Chip size="small" label={p.entity_type.toUpperCase()} color={p.entity_type === 'user' ? 'primary' : 'secondary'} />
                                            </TableCell>
                                            <TableCell sx={{ fontWeight: 600 }}>{targetName} <Typography variant="caption" color="text.secondary">(ID: {p.entity_id})</Typography></TableCell>
                                            <TableCell>
                                                {p.app_name === '*' 
                                                ? <Chip label="* Entire Suite" color="success" size="small" sx={{fontWeight:'bold'}} />
                                                : <Chip label={APPS_CONFIG.find(a => a.id === p.app_name)?.label || p.app_name} variant="outlined" size="small" />}
                                            </TableCell>
                                            <TableCell align="right">
                                                <IconButton size="small" color="error" onClick={() => handleDeletePermission(p)}>
                                                    <DeleteIcon />
                                                </IconButton>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                                {permissions.length === 0 && (
                                    <TableRow><TableCell colSpan={4} align="center" sx={{ py: 3, color: 'text.secondary' }}>No policies mapped yet.</TableCell></TableRow>
                                )}
                            </TableBody>
                        </Table>
                        </TableContainer>
                    </Box>
                </TabPanel>
            </Card>

        </Box>
    );
}
