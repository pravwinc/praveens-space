import React, { useState, useEffect, useContext, useCallback, useMemo } from 'react';
import {
    Box, Typography, TextField, Button, Paper, Grid, Card, CardContent,
    CardActions, IconButton, Dialog, DialogTitle, DialogContent, DialogActions,
    Snackbar, Alert, InputAdornment, Tooltip, Table, TableBody, TableCell,
    TableContainer, TableHead, TableRow, Chip
} from '@mui/material';
import {
    Add as AddIcon,
    ContentCopy as CopyIcon,
    Visibility as VisibilityIcon,
    VisibilityOff as VisibilityOffIcon,
    Delete as DeleteIcon,
    LockOutlined as LockIcon,
    LockOpenOutlined as UnlockIcon,
    Refresh as RefreshIcon,
    Download as DownloadIcon,
    Upload as UploadIcon,
    Edit as EditIcon,
    Link as LinkIcon,
    Search as SearchIcon,
    Check as CheckIcon
} from '@mui/icons-material';
import { UserContext } from '../App';

// ──────────────────── Crypto helpers ────────────────────
const arrayBufferToBase64 = (buffer) => {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
    return window.btoa(binary);
};
const base64ToArrayBuffer = (base64) => {
    const binary_string = window.atob(base64);
    const len = binary_string.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = binary_string.charCodeAt(i);
    return bytes.buffer;
};
const deriveKey = async (password, saltString) => {
    const enc = new TextEncoder();
    const keyMaterial = await window.crypto.subtle.importKey(
        "raw", enc.encode(password), { name: "PBKDF2" }, false, ["deriveBits", "deriveKey"]
    );
    return window.crypto.subtle.deriveKey(
        { name: "PBKDF2", salt: enc.encode(saltString), iterations: 100000, hash: "SHA-256" },
        keyMaterial,
        { name: "AES-GCM", length: 256 },
        true, ["encrypt", "decrypt"]
    );
};
const encryptData = async (key, dataObj) => {
    const enc = new TextEncoder();
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const encrypted = await window.crypto.subtle.encrypt(
        { name: "AES-GCM", iv }, key, enc.encode(JSON.stringify(dataObj))
    );
    return { iv: arrayBufferToBase64(iv), ciphertext: arrayBufferToBase64(encrypted) };
};
const decryptData = async (key, encryptedObj) => {
    try {
        const iv = base64ToArrayBuffer(encryptedObj.iv);
        const ciphertext = base64ToArrayBuffer(encryptedObj.ciphertext);
        const decrypted = await window.crypto.subtle.decrypt(
            { name: "AES-GCM", iv: new Uint8Array(iv) }, key, ciphertext
        );
        return JSON.parse(new TextDecoder().decode(decrypted));
    } catch (e) { return null; }
};

// ──────────────────── Username masking ────────────────────
const maskUsername = (username) => {
    if (!username) return '(no username)';
    const atIndex = username.indexOf('@');
    if (atIndex > 0) {
        const local = username.substring(0, atIndex);
        const domain = username.substring(atIndex);
        const visibleChars = Math.min(4, local.length);
        return local.substring(0, visibleChars) + '•'.repeat(Math.max(0, local.length - visibleChars)) + domain;
    }
    const visibleChars = Math.min(4, username.length);
    return username.substring(0, visibleChars) + '•'.repeat(Math.max(0, username.length - visibleChars));
};

// ──────────────────── CSV Export with password ────────────────────
const buildCsvContent = (items) => {
    let csv = "Name,URL,Username,Password,Notes\n";
    items.forEach(item => {
        if (item._failed) return;
        const q = (s) => typeof s === 'string' ? `"${s.replace(/"/g, '""')}"` : '""';
        csv += [q(item.name), q(item.url), q(item.username), q(item.password), q(item.notes)].join(",") + "\n";
    });
    return csv;
};

const encryptCsvWithPassword = async (csvText, password) => {
    const enc = new TextEncoder();
    const salt = window.crypto.getRandomValues(new Uint8Array(16));
    const keyMaterial = await window.crypto.subtle.importKey(
        "raw", enc.encode(password), { name: "PBKDF2" }, false, ["deriveKey"]
    );
    const key = await window.crypto.subtle.deriveKey(
        { name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" },
        keyMaterial, { name: "AES-GCM", length: 256 }, false, ["encrypt"]
    );
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const ciphertext = await window.crypto.subtle.encrypt(
        { name: "AES-GCM", iv }, key, enc.encode(csvText)
    );
    // Produce a self-contained JSON wrapper so the user can decode it later
    return JSON.stringify({
        _info: "Password-protected vault export. Use the Password Manager Import to restore.",
        salt: arrayBufferToBase64(salt),
        iv: arrayBufferToBase64(iv),
        ciphertext: arrayBufferToBase64(ciphertext)
    }, null, 2);
};

// ──────────────────── Main Component ────────────────────
const PasswordManager = () => {
    const userContext = useContext(UserContext);
    const [cryptKey, setCryptKey] = useState(null);
    const [masterPassword, setMasterPassword] = useState('');
    const [isUnlocked, setIsUnlocked] = useState(false);
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(false);
    const [viewMode, setViewMode] = useState('list');
    const [itemSearch, setItemSearch] = useState('');

    // Filtered items computed from search - avoids IIFE in JSX
    const filteredItems = useMemo(() => {
        if (!itemSearch.trim()) return items;
        const q = itemSearch.toLowerCase();
        return items.filter(i =>
            i.name?.toLowerCase().includes(q) ||
            i.username?.toLowerCase().includes(q) ||
            i.url?.toLowerCase().includes(q)
        );
    }, [items, itemSearch]);

    const [openDialog, setOpenDialog] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [formData, setFormData] = useState({ name: '', username: '', url: '', password: '', notes: '' });
    const [showPassword, setShowPassword] = useState(false);
    const [saved, setSaved] = useState(false);
    const [copiedId, setCopiedId] = useState(null);

    // Per-item username reveal map
    const [revealedUsernames, setRevealedUsernames] = useState({});
    const toggleUsernameReveal = (id) =>
        setRevealedUsernames(prev => ({ ...prev, [id]: !prev[id] }));

    // Export password dialog
    const [exportDialogOpen, setExportDialogOpen] = useState(false);
    const [exportPassword, setExportPassword] = useState('');
    const [exportConfirm, setExportConfirm] = useState('');
    const [showExportPwd, setShowExportPwd] = useState(false);

    const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'info' });
    const showMsg = (message, severity = 'success') => setSnackbar({ open: true, message, severity });

    const generatePassword = () => {
        const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+~`|}{[]:;?><,./-=";
        let pass = "";
        for (let i = 0; i < 16; i++) pass += chars.charAt(Math.floor(Math.random() * chars.length));
        setFormData(prev => ({ ...prev, password: pass }));
    };

    const handleUnlock = async (e) => {
        e.preventDefault();
        if (!masterPassword) return;
        setLoading(true);
        try {
            const key = await deriveKey(masterPassword, userContext.username + "-vault-salt");
            setCryptKey(key);
            setIsUnlocked(true);
            await loadItems(key);
            showMsg("Vault unlocked successfully.");
        } catch (e) {
            showMsg("Failed to unlock vault.", "error");
        } finally {
            setLoading(false);
            setMasterPassword('');
        }
    };

    const handleLock = () => {
        setCryptKey(null);
        setIsUnlocked(false);
        setItems([]);
        setRevealedUsernames({});
        showMsg("Vault locked.");
    };

    const loadItems = useCallback(async (key) => {
        try {
            const res = await fetch('/api/vault', {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` }
            });
            if (res.ok) {
                const data = await res.json();
                const decryptedItems = [];
                for (let item of data) {
                    try {
                        const encData = JSON.parse(item.encrypted_data);
                        const decData = await decryptData(key, encData);
                        if (decData) {
                            decryptedItems.push({ id: item.id, ...decData });
                        } else {
                            decryptedItems.push({ id: item.id, name: "Decryption Failed - Wrong Password?", _failed: true });
                        }
                    } catch (e) {
                        decryptedItems.push({ id: item.id, name: "Corrupted Item", _failed: true });
                    }
                }
                setItems(decryptedItems);
            }
        } catch (e) {
            showMsg("Failed to load vault items.", "error");
        }
    }, []);

    const handleSaveItem = async () => {
        if (!formData.name) return showMsg("Name is required", "error");
        setLoading(true);
        try {
            const encryptedData = await encryptData(cryptKey, {
                name: formData.name, username: formData.username,
                url: formData.url, password: formData.password, notes: formData.notes
            });
            const payload = { encrypted_data: JSON.stringify(encryptedData) };
            let res;
            if (editingItem) {
                res = await fetch(`/api/vault/${editingItem.id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('authToken')}` },
                    body: JSON.stringify(payload)
                });
            } else {
                res = await fetch('/api/vault', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('authToken')}` },
                    body: JSON.stringify(payload)
                });
            }
            if (res.ok) {
                showMsg(`Item ${editingItem ? 'updated' : 'added'} successfully.`);
                setSaved(true);
                setTimeout(() => {
                    setSaved(false);
                    setOpenDialog(false);
                }, 1000);
                loadItems(cryptKey);
            } else {
                throw new Error("Server error");
            }
        } catch (e) {
            showMsg("Failed to save item.", "error");
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this item?")) return;
        try {
            const res = await fetch(`/api/vault/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` }
            });
            if (res.ok) { showMsg("Item deleted."); loadItems(cryptKey); }
        } catch (e) { showMsg("Failed to delete item.", "error"); }
    };

    const openNewDialog = () => {
        setEditingItem(null);
        setFormData({ name: '', username: '', url: '', password: '', notes: '' });
        setShowPassword(false);
        setOpenDialog(true);
    };

    const openEditDialog = (item) => {
        if (item._failed) return showMsg("Cannot edit a corrupted item.", "error");
        setEditingItem(item);
        setFormData({ name: item.name || '', username: item.username || '', url: item.url || '', password: item.password || '', notes: item.notes || '' });
        setShowPassword(false);
        setOpenDialog(true);
    };

    const copyToClipboard = (text, type = "Copied", idKey = null) => {
        navigator.clipboard.writeText(text);
        showMsg(`${type} to clipboard!`);
        if (idKey) {
            setCopiedId(idKey);
            setTimeout(() => setCopiedId(null), 2000);
        }
    };

    // ── Export ──
    const handleExportClick = () => {
        if (items.length === 0) return showMsg("Nothing to export.", "error");
        setExportPassword('');
        setExportConfirm('');
        setExportDialogOpen(true);
    };

    const handleExportConfirm = async () => {
        if (!exportPassword) return showMsg("Enter an export password.", "error");
        if (exportPassword !== exportConfirm) return showMsg("Passwords do not match.", "error");
        try {
            const csv = buildCsvContent(items);
            const encrypted = await encryptCsvWithPassword(csv, exportPassword);
            const blob = new Blob([encrypted], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'vault_export_protected.json';
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
            setExportDialogOpen(false);
            showMsg("Encrypted vault exported successfully.");
        } catch (e) {
            showMsg("Export failed.", "error");
        }
    };

    // ── Import ──
    const handleImport = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async (ev) => {
            const text = ev.target.result;
            const parseCsvRow = (row) => {
                const result = []; let curVal = ''; let inQuotes = false;
                for (let i = 0; i < row.length; i++) {
                    const char = row[i];
                    if (inQuotes) {
                        if (char === '"') { if (i < row.length - 1 && row[i + 1] === '"') { curVal += '"'; i++; } else { inQuotes = false; } }
                        else { curVal += char; }
                    } else {
                        if (char === '"') { inQuotes = true; }
                        else if (char === ',') { result.push(curVal); curVal = ''; }
                        else { curVal += char; }
                    }
                }
                result.push(curVal);
                return result;
            };

            let csvText = text;
            // Try to detect if it's an encrypted JSON export
            try {
                const parsed = JSON.parse(text);
                if (parsed.ciphertext && parsed.salt && parsed.iv) {
                    const pwd = window.prompt("This export is password-protected. Enter the export password:");
                    if (!pwd) return;
                    const saltBuf = base64ToArrayBuffer(parsed.salt);
                    const ivBuf = base64ToArrayBuffer(parsed.iv);
                    const ctBuf = base64ToArrayBuffer(parsed.ciphertext);
                    const enc = new TextEncoder();
                    const km = await window.crypto.subtle.importKey("raw", enc.encode(pwd), { name: "PBKDF2" }, false, ["deriveKey"]);
                    const key = await window.crypto.subtle.deriveKey(
                        { name: "PBKDF2", salt: new Uint8Array(saltBuf), iterations: 100000, hash: "SHA-256" },
                        km, { name: "AES-GCM", length: 256 }, false, ["decrypt"]
                    );
                    const decrypted = await window.crypto.subtle.decrypt({ name: "AES-GCM", iv: new Uint8Array(ivBuf) }, key, ctBuf);
                    csvText = new TextDecoder().decode(decrypted);
                }
            } catch (_) { /* plain CSV, continue */ }

            const rows = csvText.split("\n").filter(r => r.trim());
            if (rows.length < 2) return showMsg("Empty or invalid CSV file.", "error");
            const dataRows = rows.slice(1);
            let importedCount = 0;
            setLoading(true);
            for (let row of dataRows) {
                const cols = parseCsvRow(row);
                if (cols.length < 4) continue;
                const dataToEncrypt = { name: cols[0], url: cols[1], username: cols[2], password: cols[3], notes: cols[4] || '' };
                if (!dataToEncrypt.name) continue;
                try {
                    const encryptedData = await encryptData(cryptKey, dataToEncrypt);
                    await fetch('/api/vault', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('authToken')}` },
                        body: JSON.stringify({ encrypted_data: JSON.stringify(encryptedData) })
                    });
                    importedCount++;
                } catch (err) { console.error("Import error", err); }
            }
            setLoading(false);
            e.target.value = '';
            showMsg(`Imported ${importedCount} items successfully.`);
            loadItems(cryptKey);
        };
        reader.readAsText(file);
    };

    // ──────────────────── Item display helpers ────────────────────
    const getUsernameDisplay = (item) => {
        if (!item.username) return '(no username)';
        return revealedUsernames[item.id] ? item.username : maskUsername(item.username);
    };

    const ItemActions = ({ item }) => (
        <>
            {!item._failed && (
                <>
                    <Tooltip title="Copy Username">
                        <IconButton size="small" onClick={() => copyToClipboard(item.username, "Username", `user_${item.id}`)}>
                            {copiedId === `user_${item.id}` ? <CheckIcon fontSize="small" color="success" /> : <CopyIcon fontSize="small" />}
                        </IconButton>
                    </Tooltip>
                    <Tooltip title="Copy Password">
                        <IconButton size="small" onClick={() => copyToClipboard(item.password, "Password", `pass_${item.id}`)}>
                            {copiedId === `pass_${item.id}` ? <CheckIcon fontSize="small" color="success" /> : <LockIcon fontSize="small" />}
                        </IconButton>
                    </Tooltip>
                </>
            )}
            <Tooltip title="Edit">
                <span>
                    <IconButton size="small" onClick={() => openEditDialog(item)} disabled={item._failed}><EditIcon fontSize="small" /></IconButton>
                </span>
            </Tooltip>
            {item.url && !item._failed && (
                <Tooltip title="Copy URL">
                    <IconButton size="small" onClick={() => copyToClipboard(item.url, "URL", `url_${item.id}`)}>
                        {copiedId === `url_${item.id}` ? <CheckIcon fontSize="small" color="success" /> : <LinkIcon fontSize="small" />}
                    </IconButton>
                </Tooltip>
            )}
            <Tooltip title="Delete">
                <IconButton size="small" color="error" onClick={() => handleDelete(item.id)}><DeleteIcon fontSize="small" /></IconButton>
            </Tooltip>
        </>
    );

    // ──────────────────── Unlock Screen ────────────────────
    if (!isUnlocked) {
        return (
            <Box sx={{ maxWidth: 400, mx: 'auto', mt: 8 }}>
                <Paper elevation={3} sx={{ p: 4, textAlign: 'center', borderRadius: 4 }}>
                    <LockIcon color="primary" sx={{ fontSize: 64, mb: 2 }} />
                    <Typography variant="h5" gutterBottom fontWeight="700">Password Manager</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
                        Your vault is encrypted with zero-knowledge AES-256-GCM.<br />
                        The master password is never sent to the server.
                    </Typography>
                    <form onSubmit={handleUnlock} autoComplete="off">
                        {/* Fake username field to trick browser password managers */}
                        <input type="text" name="username" style={{ display: 'none' }} autoComplete="username" defaultValue={userContext?.username || 'user'} />
                        <TextField
                            fullWidth type="password" label="Master Password" variant="outlined"
                            value={masterPassword} onChange={(e) => setMasterPassword(e.target.value)}
                            disabled={loading} sx={{ mb: 3 }}
                            autoComplete="new-password"
                            inputProps={{
                                autoComplete: 'new-password',
                                form: {
                                    autoComplete: 'off',
                                },
                            }}
                        />
                        <Button fullWidth type="submit" variant="contained" color="primary" size="large"
                            disabled={loading || !masterPassword} startIcon={<UnlockIcon />}>
                            Unlock Vault
                        </Button>
                    </form>
                </Paper>
            </Box>
        );
    }

    // ──────────────────── Main Vault View ────────────────────
    return (
        <Box>
            {/* ── Header Bar ── */}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
                <Typography variant="h4" fontWeight="700" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <LockIcon color="primary" /> Vault
                    <Chip label={`${items.filter(i => !i._failed).length} items`} size="small" sx={{ ml: 1 }} />
                </Typography>
                <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
                    {/* Search bar */}
                    <TextField
                        size="small"
                        placeholder="Search vault…"
                        value={itemSearch}
                        onChange={e => setItemSearch(e.target.value)}
                        InputProps={{
                            startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" color="action" /></InputAdornment>,
                            sx: { borderRadius: 2 }
                        }}
                        sx={{ width: 280 }}
                    />

                    <Button variant="contained" startIcon={<AddIcon />} onClick={openNewDialog}>Add Item</Button>
                    <Button variant="outlined" component="label" startIcon={<UploadIcon />}>
                        Import <input type="file" accept=".csv,.json" hidden onChange={handleImport} />
                    </Button>
                    <Button variant="outlined" startIcon={<DownloadIcon />} onClick={handleExportClick}>Export</Button>
                    <Button variant="outlined" color="error" startIcon={<LockIcon />} onClick={handleLock}>Lock</Button>
                </Box>
            </Box>

            {/* ── Empty State ── */}
            {items.length === 0 ? (
                <Paper sx={{ p: 5, textAlign: 'center', borderRadius: 4, border: '1px dashed grey' }}>
                    <Typography variant="h6" color="text.secondary">Your vault is empty.</Typography>
                    <Button variant="text" sx={{ mt: 1 }} onClick={openNewDialog}>Add your first password</Button>
                </Paper>
            ) : (
                <Paper sx={{ borderRadius: 3, overflow: 'hidden' }}>
                    {filteredItems.map((item, idx) => (
                        <Box key={item.id} sx={{
                            display: 'flex', alignItems: 'center', px: 2.5, py: 1.8,
                            borderBottom: idx < filteredItems.length - 1 ? '1px solid' : 'none',
                            borderColor: 'divider',
                            '&:hover': { bgcolor: 'action.hover' },
                            gap: 2
                        }}>
                            {/* Icon badge */}
                            <Box sx={{
                                width: 42, height: 42, borderRadius: 2,
                                bgcolor: item._failed ? 'error.light' : 'primary.main',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                flexShrink: 0
                            }}>
                                <LockIcon sx={{ color: '#fff', fontSize: 20 }} />
                            </Box>
                            {/* Name + username */}
                            <Box sx={{ flex: 1, minWidth: 0 }}>
                                <Typography fontWeight={600} noWrap color={item._failed ? 'error.main' : 'text.primary'}>
                                    {item.name}
                                </Typography>
                                {!item._failed && (
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                        <Typography variant="caption" color="text.secondary" noWrap>
                                            {getUsernameDisplay(item)}
                                        </Typography>
                                        <IconButton size="small" sx={{ p: 0.2 }} onClick={() => toggleUsernameReveal(item.id)}>
                                            {revealedUsernames[item.id] ? <VisibilityOffIcon sx={{ fontSize: 13 }} /> : <VisibilityIcon sx={{ fontSize: 13 }} />}
                                        </IconButton>
                                    </Box>
                                )}
                            </Box>
                            {/* URL chip with full-URL tooltip */}
                            {item.url && !item._failed && (() => {
                                const fullUrl = item.url.startsWith('http') ? item.url : `https://${item.url}`;
                                let display = fullUrl;
                                try { display = new URL(fullUrl).hostname; } catch (_) { }
                                return (
                                    <Tooltip title={item.url} arrow>
                                        <Chip
                                            label={display}
                                            size="small" variant="outlined" component="a"
                                            href={fullUrl} target="_blank" clickable
                                            sx={{ maxWidth: 160, fontSize: '0.72rem' }}
                                        />
                                    </Tooltip>
                                );
                            })()}
                            {/* Actions */}
                            <Box sx={{ display: 'flex', gap: 0.5, flexShrink: 0 }}>
                                <ItemActions item={item} />
                            </Box>
                        </Box>
                    ))}
                </Paper>
            )}


            {/* ── Add/Edit Dialog ── */}
            <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
                <DialogTitle>{editingItem ? 'Edit Vault Item' : 'New Vault Item'}</DialogTitle>
                <DialogContent dividers>
                    <form autoComplete="off" style={{ display: 'flex', flexDirection: 'column' }}>
                        {/* Hidden input to prevent browsers from autofilling mistakenly */}
                        <input style={{ display: 'none' }} type="text" name="fakeusernameremembered" />
                        <input style={{ display: 'none' }} type="password" name="fakepasswordremembered" />

                        <TextField fullWidth label="Title / Name" variant="outlined" margin="normal"
                            value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} autoFocus required autoComplete="off" />
                        <TextField fullWidth label="Username / Email" variant="outlined" margin="normal"
                            value={formData.username} onChange={e => setFormData({ ...formData, username: e.target.value })} autoComplete="off" />
                        <TextField fullWidth label="URL / Website" variant="outlined" margin="normal"
                            value={formData.url} onChange={e => setFormData({ ...formData, url: e.target.value })} autoComplete="off" />
                        <TextField
                            fullWidth label="Password" variant="outlined" margin="normal"
                            type={showPassword ? 'text' : 'password'}
                            value={formData.password} onChange={e => setFormData({ ...formData, password: e.target.value })}
                            autoComplete="new-password"
                            inputProps={{
                                autoComplete: 'new-password',
                                form: {
                                    autoComplete: 'off',
                                },
                            }}
                            InputProps={{
                                endAdornment: (
                                    <InputAdornment position="end">
                                        <Tooltip title="Generate Password">
                                            <IconButton onClick={generatePassword} edge="end" sx={{ mr: 1 }}><RefreshIcon /></IconButton>
                                        </Tooltip>
                                        <IconButton onClick={() => setShowPassword(!showPassword)} edge="end">
                                            {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                                        </IconButton>
                                    </InputAdornment>
                                )
                            }}
                        />
                        <TextField fullWidth label="Secure Notes" variant="outlined" margin="normal" multiline rows={3}
                            value={formData.notes} onChange={e => setFormData({ ...formData, notes: e.target.value })} autoComplete="off" />
                    </form>
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <Button onClick={() => setOpenDialog(false)}>Cancel</Button>
                    <Button onClick={saved ? undefined : handleSaveItem} variant="contained" disabled={loading || !formData.name} startIcon={saved ? <CheckIcon sx={{ color: '#4caf50' }} /> : null}>
                        {saved ? "Saved" : "Save Securely"}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* ── Export Password Dialog ── */}
            <Dialog open={exportDialogOpen} onClose={() => setExportDialogOpen(false)} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
                <DialogTitle>Export — Set Export Password</DialogTitle>
                <DialogContent dividers>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        Your vault will be exported as an encrypted file protected by this password.
                        Keep it safe — you'll need it to import back!
                    </Typography>
                    <TextField
                        fullWidth label="Export Password" variant="outlined" margin="normal"
                        type={showExportPwd ? 'text' : 'password'}
                        value={exportPassword} onChange={e => setExportPassword(e.target.value)}
                        InputProps={{
                            endAdornment: (
                                <InputAdornment position="end">
                                    <IconButton onClick={() => setShowExportPwd(p => !p)} edge="end">
                                        {showExportPwd ? <VisibilityOffIcon /> : <VisibilityIcon />}
                                    </IconButton>
                                </InputAdornment>
                            )
                        }}
                    />
                    <TextField
                        fullWidth label="Confirm Password" variant="outlined" margin="normal"
                        type="password"
                        value={exportConfirm} onChange={e => setExportConfirm(e.target.value)}
                        error={exportConfirm.length > 0 && exportPassword !== exportConfirm}
                        helperText={exportConfirm.length > 0 && exportPassword !== exportConfirm ? "Passwords don't match" : ''}
                    />
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <Button onClick={() => setExportDialogOpen(false)}>Cancel</Button>
                    <Button onClick={handleExportConfirm} variant="contained"
                        disabled={!exportPassword || exportPassword !== exportConfirm}>
                        Download Encrypted Export
                    </Button>
                </DialogActions>
            </Dialog>

            <Snackbar open={snackbar.open} autoHideDuration={4000} onClose={() => setSnackbar({ ...snackbar, open: false })}>
                <Alert onClose={() => setSnackbar({ ...snackbar, open: false })} severity={snackbar.severity} sx={{ width: '100%' }}>
                    {snackbar.message}
                </Alert>
            </Snackbar>
        </Box >
    );
};

export default PasswordManager;
