import React, { useState } from 'react';
import { 
  Box, Typography, Button, Paper, TextField, IconButton, Tooltip, Divider, Stack 
} from '@mui/material';
import { useEditor, EditorContent } from '@tiptap/react';
import { StarterKit } from '@tiptap/starter-kit';
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table-row';
import { TableCell } from '@tiptap/extension-table-cell';
import { TableHeader } from '@tiptap/extension-table-header';
import { Image } from '@tiptap/extension-image';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SaveIcon from '@mui/icons-material/Save';
import FormatBoldIcon from '@mui/icons-material/FormatBold';
import FormatItalicIcon from '@mui/icons-material/FormatItalic';
import FormatListBulletedIcon from '@mui/icons-material/FormatListBulleted';
import FormatQuoteIcon from '@mui/icons-material/FormatQuote';
import TableChartIcon from '@mui/icons-material/TableChart';
import ImageIcon from '@mui/icons-material/Image';
import DataObjectIcon from '@mui/icons-material/DataObject';
import FormatClearIcon from '@mui/icons-material/FormatClear';
import DeleteSweepIcon from '@mui/icons-material/DeleteSweep';
import HorizontalRuleIcon from '@mui/icons-material/HorizontalRule';
import VisibilityIcon from '@mui/icons-material/Visibility';
import EditNoteIcon from '@mui/icons-material/EditNote';
import LayersClearIcon from '@mui/icons-material/LayersClear';
import CodeIcon from '@mui/icons-material/Code';
import CheckIcon from '@mui/icons-material/Check';

const MenuBar = ({ editor, showHtml, toggleHtmlView }) => {
  if (!editor) return null;

  const addImage = () => {
    const url = window.prompt('URL of the image (e.g. https://domain.com/image.jpg)');
    if (url) {
      editor.chain().focus().setImage({ src: url }).run();
    }
  };

  const insertVariable = () => {
    const varName = window.prompt('Enter variable name (e.g. first_name)');
    if (varName) {
      editor.chain().focus().insertContent(`{{ ${varName} }}`).run();
    }
  };

  const addTable = () => {
    editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
  };

  return (
    <Box sx={{ borderBottom: 1, borderColor: 'divider', p: 1, display: 'flex', gap: 1, flexWrap: 'wrap', bgcolor: 'background.default', alignItems: 'center' }}>
      <Tooltip title="Heading 1">
        <Button size="small" sx={{ minWidth: 32 }} color={editor.isActive('heading', { level: 1 }) ? 'primary' : 'inherit'} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}>
          H1
        </Button>
      </Tooltip>
      <Tooltip title="Heading 2">
        <Button size="small" sx={{ minWidth: 32 }} color={editor.isActive('heading', { level: 2 }) ? 'primary' : 'inherit'} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>
          H2
        </Button>
      </Tooltip>
      <Tooltip title="Heading 3">
        <Button size="small" sx={{ minWidth: 32 }} color={editor.isActive('heading', { level: 3 }) ? 'primary' : 'inherit'} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>
          H3
        </Button>
      </Tooltip>
      <Divider orientation="vertical" flexItem />

      <Tooltip title="Bold">
        <IconButton size="small" onClick={() => editor.chain().focus().toggleBold().run()} color={editor.isActive('bold') ? 'primary' : 'default'}>
          <FormatBoldIcon />
        </IconButton>
      </Tooltip>
      <Tooltip title="Italic">
        <IconButton size="small" onClick={() => editor.chain().focus().toggleItalic().run()} color={editor.isActive('italic') ? 'primary' : 'default'}>
          <FormatItalicIcon />
        </IconButton>
      </Tooltip>
      <Divider orientation="vertical" flexItem />

      <Tooltip title="Bullet List">
        <IconButton size="small" onClick={() => editor.chain().focus().toggleBulletList().run()} color={editor.isActive('bulletList') ? 'primary' : 'default'}>
          <FormatListBulletedIcon />
        </IconButton>
      </Tooltip>
      <Tooltip title="Quote">
        <IconButton size="small" onClick={() => editor.chain().focus().toggleBlockquote().run()} color={editor.isActive('blockquote') ? 'primary' : 'default'}>
          <FormatQuoteIcon />
        </IconButton>
      </Tooltip>
      <Tooltip title="Horizontal Line">
        <IconButton size="small" onClick={() => editor.chain().focus().setHorizontalRule().run()}>
          <HorizontalRuleIcon />
        </IconButton>
      </Tooltip>
      <Divider orientation="vertical" flexItem />

      <Tooltip title="Insert Table">
        <IconButton size="small" onClick={addTable}>
          <TableChartIcon />
        </IconButton>
      </Tooltip>
      <Tooltip title="Insert Image Link">
        <IconButton size="small" onClick={addImage}>
          <ImageIcon />
        </IconButton>
      </Tooltip>
      <Tooltip title="Insert Variable {{ var }}">
        <IconButton size="small" onClick={insertVariable} color="secondary">
          <DataObjectIcon />
        </IconButton>
      </Tooltip>
      <Divider orientation="vertical" flexItem />

      <Tooltip title="Toggle HTML View">
        <IconButton size="small" onClick={toggleHtmlView} color={showHtml ? 'primary' : 'default'}>
          <CodeIcon />
        </IconButton>
      </Tooltip>
      <Divider orientation="vertical" flexItem />

      <Tooltip title="Clear Formatting">
        <IconButton size="small" onClick={() => editor.chain().focus().clearNodes().unsetAllMarks().run()}>
          <FormatClearIcon />
        </IconButton>
      </Tooltip>
      <Tooltip title="Clear Entire Document (Erase All)">
        <IconButton size="small" color="error" onClick={() => { if(window.confirm('Erase all contents?')) editor.chain().focus().clearContent().run() }}>
          <DeleteSweepIcon />
        </IconButton>
      </Tooltip>
    </Box>
  );
};

export default function TemplateEditor({ onBack, existingTemplate = null }) {
  const [name, setName] = useState(existingTemplate ? existingTemplate.name : '');
  const [description, setDescription] = useState(existingTemplate ? existingTemplate.description : '');
  const [saving, setSaving] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [showHtml, setShowHtml] = useState(false);
  const [htmlCode, setHtmlCode] = useState('');
  const [saved, setSaved] = useState(false);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      Image.configure({ inline: true, allowBase64: true }),
    ],
    content: existingTemplate ? existingTemplate.content_html : `
      <div style="text-align: center;">
        <h1>CERTIFICATE OF ACHIEVEMENT</h1>
        <p><i>This certifies that</i></p>
        <h2>{{ first_name }} {{ last_name }}</h2>
        <p>Has successfully completed all requirements for the {{ program_name }} program.</p>
        <hr>
        <p><strong>Date Issued:</strong> {{ issue_date }}</p>
      </div>
    `,
  });

  // Toggle editor editability based on previewMode
  React.useEffect(() => {
    if (editor) {
      editor.setEditable(!previewMode);
    }
  }, [previewMode, editor]);

  const toggleHtmlView = () => {
    if (!showHtml) {
      setHtmlCode(editor.getHTML());
    } else {
      editor.commands.setContent(htmlCode);
    }
    setShowHtml(!showHtml);
  };

  const handleSave = async () => {
    if (!name) return alert('Template Name is required');
    setSaving(true);
    
    let htmlContent = '';
    if (showHtml) {
      htmlContent = htmlCode;
      editor.commands.setContent(htmlCode);
    } else {
      htmlContent = editor.getHTML();
    }
    
    try {
      const url = existingTemplate 
        ? `/documents/templates/${existingTemplate.id}` 
        : `/documents/templates`;
      
      const method = existingTemplate ? 'PUT' : 'POST';

      const resp = await fetch(url, {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          description,
          content_html: htmlContent
        })
      });

      if (resp.ok) {
        setSaved(true);
        setTimeout(() => {
          setSaved(false);
          onBack();
        }, 1000);
      } else {
        alert('Failed to save template');
      }
    } catch (e) {
      alert('Error connecting to backend');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <IconButton onClick={onBack} sx={{ mr: 2 }}>
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="h5" fontWeight="bold">
          {existingTemplate ? 'Edit Template' : 'Create New Template'}
        </Typography>
      </Box>

      <Paper sx={{ p: 3, mb: 3, borderRadius: 2 }}>
        <Stack spacing={2} sx={{ mb: 3 }}>
          <TextField 
            label="Template Name" 
            variant="outlined" 
            fullWidth 
            value={name} 
            onChange={(e) => setName(e.target.value)} 
            required
          />
          <TextField 
            label="Description (Optional)" 
            variant="outlined" 
            fullWidth 
            value={description} 
            onChange={(e) => setDescription(e.target.value)} 
          />
        </Stack>
      </Paper>

      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
        <Box>
          <Typography variant="subtitle1" fontWeight="bold">
            Document Content
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Use the <code>{"{{"} {"}}"}</code> icon to insert dynamic variables that match your spreadsheet column names.
          </Typography>
        </Box>
        <Button 
          variant={previewMode ? "contained" : "outlined"}
          color={previewMode ? "secondary" : "primary"}
          startIcon={previewMode ? <EditNoteIcon /> : <VisibilityIcon />}
          onClick={() => setPreviewMode(!previewMode)}
        >
          {previewMode ? 'Exit Preview' : 'Show Preview'}
        </Button>
      </Box>

      <Paper 
        elevation={previewMode ? 6 : 1}
        sx={{ 
          display: 'flex', flexDirection: 'column', 
          minHeight: 500, borderRadius: 2, overflow: 'hidden',
          border: '1px solid', borderColor: previewMode ? 'secondary.main' : 'divider',
          transition: 'all 0.3s',
          backgroundColor: previewMode ? '#fdfdfd' : 'inherit',
          '& .ProseMirror': {
            flexGrow: 1, p: 5, outline: 'none', maxWidth: 850, margin: '0 auto',
            backgroundColor: '#ffffff',
            boxShadow: previewMode ? '0 0 10px rgba(0,0,0,0.1)' : 'none',
            '& table': {
              borderCollapse: 'collapse', width: '100%', margin: '1em 0',
              '& td, & th': { border: '1px solid #c0c0c0', padding: '12px' },
              '& th': { backgroundColor: '#f0f4f8', textAlign: 'left', fontWeight: 'bold' }
            },
            '& img': { maxWidth: '100%', height: 'auto', display: 'block', margin: '10px auto' },
            '& hr': { borderTop: '2px solid #eaebf1', margin: '2rem 0' },
            '& h1': { color: '#1a237e', textAlign: 'center', fontWeight: 800 },
            '& h2': { color: '#005b9f' },
            '& blockquote': { borderLeft: '4px solid #005b9f', pl: 2, fontStyle: 'italic', color: '#555' }
          }
        }}
      >
        {!previewMode && <MenuBar editor={editor} showHtml={showHtml} toggleHtmlView={toggleHtmlView} />}
        <Box sx={{ flexGrow: 1, backgroundColor: previewMode ? '#e0e5ec' : 'background.paper', overflowY: 'auto' }}>
          {showHtml ? (
            <TextField
              multiline
              fullWidth
              value={htmlCode}
              onChange={(e) => setHtmlCode(e.target.value)}
              sx={{ p: 2, height: '100%', '& .MuiInputBase-root': { minHeight: '100%', alignItems: 'flex-start', fontFamily: 'monospace' } }}
            />
          ) : (
            <EditorContent editor={editor} style={{ height: '100%' }} />
          )}
        </Box>
      </Paper>

      <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
        <Button variant="outlined" onClick={onBack}>Cancel</Button>
        <Button variant="contained" onClick={handleSave} disabled={saving || saved} startIcon={saved ? <CheckIcon /> : <SaveIcon />}>
          {saving ? 'Saving...' : saved ? 'Saved' : 'Save Template'}
        </Button>
      </Box>
    </Box>
  );
}
