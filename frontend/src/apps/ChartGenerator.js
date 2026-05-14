import React, { useState, useCallback, useContext } from 'react';
import { 
    Box, Typography, Paper, Grid, Button, FormControl, InputLabel, 
    Select, MenuItem, Chip, OutlinedInput, Stack, Divider, useTheme, TextField
} from '@mui/material';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import InsertChartIcon from '@mui/icons-material/InsertChart';
import ShowChartIcon from '@mui/icons-material/ShowChart';
import PieChartIcon from '@mui/icons-material/PieChart';
import DonutLargeIcon from '@mui/icons-material/DonutLarge';
import ScatterPlotIcon from '@mui/icons-material/ScatterPlot';
import StackedLineChartIcon from '@mui/icons-material/StackedLineChart';
import DownloadIcon from '@mui/icons-material/Download';
import * as XLSX from 'xlsx';
import html2canvas from 'html2canvas';
import {
    ResponsiveContainer, BarChart, Bar, LineChart, Line, AreaChart, Area,
    PieChart, Pie, ScatterChart, Scatter, XAxis, YAxis, CartesianGrid,
    Tooltip, Legend, Cell
} from 'recharts';
import { ColorModeContext } from '../App';

const CHART_TYPES = [
    { id: 'bar', label: 'Bar Chart', icon: <InsertChartIcon /> },
    { id: 'line', label: 'Line Chart', icon: <ShowChartIcon /> },
    { id: 'area', label: 'Area Chart', icon: <StackedLineChartIcon /> },
    { id: 'pie', label: 'Pie Chart', icon: <PieChartIcon /> },
    { id: 'donut', label: 'Donut Chart', icon: <DonutLargeIcon /> },
    { id: 'scatter', label: 'Scatter Plot', icon: <ScatterPlotIcon /> }
];

const COLORS = ['#00f2ff', '#7b1fa2', '#ff4081', '#ff9100', '#00e676', '#2196f3'];

export default function ChartGenerator() {
    const theme = useTheme();
    
    // Data State
    const [data, setData] = useState([]);
    const [columns, setColumns] = useState([]);
    const [fileName, setFileName] = useState('');
    
    // Configuration State
    const [chartType, setChartType] = useState('bar');
    const [xAxisKey, setXAxisKey] = useState('');
    const [yAxisKeys, setYAxisKeys] = useState([]);
    
    // Raw Text Data
    const [rawText, setRawText] = useState('');

    const processJSON = (jsonData) => {
        if (jsonData.length > 0) {
            setData(jsonData);
            const cols = Object.keys(jsonData[0]);
            setColumns(cols);
            
            if (cols.length > 0) setXAxisKey(cols[0]);
            
            let numericFound = false;
            for(let c of cols) {
               if (typeof jsonData[0][c] === 'number' || !isNaN(parseFloat(jsonData[0][c]))) {
                   setYAxisKeys([c]);
                   numericFound = true;
                   break;
               }
            }
            if (!numericFound && cols.length > 1) {
                 setYAxisKeys([cols[1]]);
            }
        } else {
             alert("No valid data found to process.");
        }
    };

    const handleFileUpload = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        setFileName(file.name);
        const reader = new FileReader();

        reader.onload = (event) => {
            try {
                const buffer = event.target.result;
                const workbook = XLSX.read(buffer, { type: 'array' });
                const firstSheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[firstSheetName];
                const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: "" });
                
                processJSON(jsonData);
            } catch (error) {
                console.error("Error reading file:", error);
                alert("Failed to read file. Please ensure it is a valid CSV, JSON, or Excel format.");
            }
        };

        reader.readAsArrayBuffer(file);
    };

    const handleLoadPasted = () => {
        if (!rawText.trim()) return;
        try {
             let jsonData;
             if (rawText.trim().startsWith('[') || rawText.trim().startsWith('{')) {
                  let parsed = JSON.parse(rawText.trim());
                  if (!Array.isArray(parsed)) parsed = [parsed];
                  jsonData = parsed;
             } else {
                  const workbook = XLSX.read(rawText, { type: 'string' });
                  const firstSheetName = workbook.SheetNames[0];
                  const worksheet = workbook.Sheets[firstSheetName];
                  jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: "" });
             }
             setFileName('Pasted Data');
             processJSON(jsonData);
        } catch (error) {
             console.error(error);
             alert("Failed to parse pasted data. Please ensure it is valid JSON or CSV.");
        }
    };

    const handleYAxisChange = (event) => {
        const { target: { value } } = event;
        // Pie/Donut only supports one Y value gracefully
        if ((chartType === 'pie' || chartType === 'donut') && value.length > 1) {
             setYAxisKeys([value[value.length - 1]]);
        } else {
             setYAxisKeys(typeof value === 'string' ? value.split(',') : value);
        }
    };

    const handleChartTypeChange = (typeId) => {
         setChartType(typeId);
         if ((typeId === 'pie' || typeId === 'donut') && yAxisKeys.length > 1) {
             setYAxisKeys([yAxisKeys[0]]);
         }
    };

    const handleDownload = async () => {
        const chartElement = document.querySelector('.recharts-wrapper');
        if (!chartElement) return;

        try {
            const canvas = await html2canvas(chartElement, {
                 backgroundColor: theme.palette.background.paper,
                 scale: 2 // Output at 2x resolution for premium look
            });
            const imgURI = canvas.toDataURL('image/png').replace('image/png', 'image/octet-stream');
            
            const link = document.createElement('a');
            link.download = `chart_${chartType}_${new Date().getTime()}.png`;
            link.href = imgURI;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } catch (error) {
            console.error("Export error", error);
            alert("Failed to output PNG.");
        }
    };

    const renderChart = () => {
        if (!data.length || !xAxisKey || !yAxisKeys.length) {
             return (
                 <Box display="flex" justifyContent="center" alignItems="center" height="400px" sx={{ color: 'text.secondary' }}>
                     <Typography variant="h6">Upload data and select axes to preview chart</Typography>
                 </Box>
             );
        }

        const CustomTooltip = ({ active, payload, label }) => {
            if (active && payload && payload.length) {
              return (
                <Paper sx={{ p: 2, background: 'rgba(13, 17, 29, 0.8)', border: '1px solid #333', backdropFilter: 'blur(10px)', color: '#fff' }}>
                  <Typography variant="subtitle2" fontWeight="bold" sx={{ mb: 1 }}>{`${label || ''}`}</Typography>
                  {payload.map((entry, index) => (
                      <Typography key={index} variant="body2" sx={{ color: entry.color || entry.payload.fill || COLORS[index % COLORS.length] }}>
                          {`${entry.name}: ${entry.value}`}
                      </Typography>
                  ))}
                </Paper>
              );
            }
            return null;
        };

        const renderGradients = () => (
             <defs>
                 {COLORS.map((color, idx) => (
                     <linearGradient key={`colorGradient-${idx}`} id={`colorGradient-${idx}`} x1="0" y1="0" x2="0" y2="1">
                         <stop offset="5%" stopColor={color} stopOpacity={0.8}/>
                         <stop offset="95%" stopColor={color} stopOpacity={0.2}/>
                     </linearGradient>
                 ))}
             </defs>
        );

        const commonProps = {
            data: data,
            margin: { top: 20, right: 30, left: 20, bottom: 20 }
        };

        const CartesianComponent = () => (
            <CartesianGrid strokeDasharray="3 3" stroke={theme.palette.mode === 'dark' ? '#333' : '#ccc'} vertical={false} />
        );

        if (chartType === 'bar') {
            return (
                <ResponsiveContainer key={`area-${xAxisKey}-${yAxisKeys.join('-')}`} width="100%" height={650}>
                    <BarChart {...commonProps}>
                        {renderGradients()}
                        <CartesianComponent />
                        <XAxis dataKey={xAxisKey} stroke={theme.palette.text.secondary} tick={{fill: theme.palette.text.secondary}} />
                        <YAxis stroke={theme.palette.text.secondary} tick={{fill: theme.palette.text.secondary}} />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend />
                        {yAxisKeys.map((key, idx) => (
                            <Bar key={key} dataKey={key} fill={`url(#colorGradient-${idx % COLORS.length})`} radius={[8, 8, 0, 0]} />
                        ))}
                    </BarChart>
                </ResponsiveContainer>
            );
        }

        if (chartType === 'line') {
            return (
                <ResponsiveContainer key={`area-${xAxisKey}-${yAxisKeys.join('-')}`} width="100%" height={650}>
                    <LineChart {...commonProps}>
                        <CartesianComponent />
                        <XAxis dataKey={xAxisKey} stroke={theme.palette.text.secondary} />
                        <YAxis stroke={theme.palette.text.secondary} />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend />
                        {yAxisKeys.map((key, idx) => (
                            <Line key={key} type="monotone" dataKey={key} stroke={COLORS[idx % COLORS.length]} strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 8 }} />
                        ))}
                    </LineChart>
                </ResponsiveContainer>
            );
        }

        if (chartType === 'area') {
            return (
                <ResponsiveContainer key={`area-${xAxisKey}-${yAxisKeys.join('-')}`} width="100%" height={650}>
                    <AreaChart {...commonProps}>
                        {renderGradients()}
                        <CartesianComponent />
                        <XAxis dataKey={xAxisKey} stroke={theme.palette.text.secondary} />
                        <YAxis stroke={theme.palette.text.secondary} />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend />
                        {yAxisKeys.map((key, idx) => (
                            <Area key={key} type="monotone" dataKey={key} stroke={COLORS[idx % COLORS.length]} fill={`url(#colorGradient-${idx % COLORS.length})`} strokeWidth={2} />
                        ))}
                    </AreaChart>
                </ResponsiveContainer>
            );
        }

        if (chartType === 'pie' || chartType === 'donut') {
             return (
                <ResponsiveContainer key={`area-${xAxisKey}-${yAxisKeys.join('-')}`} width="100%" height={650}>
                    <PieChart>
                        <Tooltip content={<CustomTooltip />} />
                        <Legend />
                        <Pie
                            data={data}
                            nameKey={xAxisKey}
                            dataKey={yAxisKeys[0]}
                            cx="50%"
                            cy="50%"
                            innerRadius={chartType === 'donut' ? 80 : 0}
                            outerRadius={140}
                            paddingAngle={chartType === 'donut' ? 3 : 0}
                            fill="#8884d8"
                            stroke={theme.palette.background.paper}
                            strokeWidth={2}
                            labelLine={false}
                            label={({ cx, cy, midAngle, innerRadius, outerRadius, value, index }) => {
                                const RADIAN = Math.PI / 180;
                                const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
                                const x = cx + radius * Math.cos(-midAngle * RADIAN);
                                const y = cy + radius * Math.sin(-midAngle * RADIAN);
                                return (
                                    <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize="12" fontWeight="bold">
                                        {value}
                                    </text>
                                );
                            }}
                        >
                             {data.map((entry, index) => (
                                 <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                             ))}
                        </Pie>
                    </PieChart>
                </ResponsiveContainer>
            );
        }

        if (chartType === 'scatter') {
             return (
                <ResponsiveContainer key={`area-${xAxisKey}-${yAxisKeys.join('-')}`} width="100%" height={650}>
                    <ScatterChart {...commonProps}>
                        <CartesianComponent />
                        <XAxis dataKey={xAxisKey} stroke={theme.palette.text.secondary} />
                        <YAxis dataKey={yAxisKeys[0]} stroke={theme.palette.text.secondary} />
                        <Tooltip cursor={{ strokeDasharray: '3 3' }} content={<CustomTooltip />} />
                        <Legend />
                        {yAxisKeys.map((key, idx) => (
                             <Scatter key={key} name={key} data={data} fill={COLORS[idx % COLORS.length]} />
                        ))}
                    </ScatterChart>
                </ResponsiveContainer>
            );
        }

        return null;
    };

    return (
        <Box>
            <Grid container spacing={3}>
                
                {/* Configuration Sidebar */}
                <Grid item xs={12} md={4} lg={3}>
                    <Paper sx={{ p: 3, borderRadius: 3, display: 'flex', flexDirection: 'column', gap: 3, border: '1px solid', borderColor: 'divider' }}>
                        
                        <Typography variant="h6" fontWeight="bold" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <ShowChartIcon color="primary" /> Graph Options
                        </Typography>

                        {/* File Upload Box */}
                        <Box sx={{ p: 2, border: '2px dashed', borderColor: 'primary.main', borderRadius: 2, textAlign: 'center', bgcolor: 'background.default', cursor: 'pointer', position: 'relative' }}>
                            <input
                              accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel, application/json"
                              style={{ display: 'none' }}
                              id="chart-file-upload"
                              type="file"
                              onChange={handleFileUpload}
                            />
                            <label htmlFor="chart-file-upload" style={{ cursor: 'pointer', width: '100%', display: 'block' }}>
                                <UploadFileIcon sx={{ fontSize: 40, color: 'primary.main', mb: 1 }} />
                                <Typography variant="subtitle2" fontWeight="bold">
                                    {fileName ? fileName : 'Upload Dataset'}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                    CSV, XLSX, or JSON
                                </Typography>
                            </label>
                        </Box>
                        
                        <Typography variant="caption" color="text.secondary" align="center" sx={{ display: 'block', mt: -1 }}>
                             OR
                        </Typography>
                        
                        <Box>
                            <TextField 
                                fullWidth 
                                multiline 
                                rows={4} 
                                size="small"
                                placeholder='Paste raw CSV or JSON data here...'
                                value={rawText}
                                onChange={e => setRawText(e.target.value)}
                            />
                            <Button 
                                variant="contained" 
                                color="primary" 
                                fullWidth 
                                sx={{ mt: 1 }} 
                                disabled={!rawText.trim()}
                                onClick={handleLoadPasted}
                            >
                                Process Pasted Data
                            </Button>
                        </Box>

                        <Divider />

                        {/* Chart Type Selection */}
                        <Box>
                            <Typography variant="subtitle2" sx={{ mb: 1 }}>Chart Type</Typography>
                            <Grid container spacing={1}>
                                {CHART_TYPES.map(type => (
                                    <Grid item xs={6} key={type.id}>
                                        <Button
                                            variant={chartType === type.id ? 'contained' : 'outlined'}
                                            fullWidth
                                            size="small"
                                            startIcon={type.icon}
                                            onClick={() => handleChartTypeChange(type.id)}
                                            sx={{ justifyContent: 'flex-start', py: 1, textTransform: 'none', fontWeight: 600, borderColor: chartType === type.id ? 'transparent' : 'divider' }}
                                        >
                                            {type.label}
                                        </Button>
                                    </Grid>
                                ))}
                            </Grid>
                        </Box>

                        {/* Axis Controls */}
                        <FormControl fullWidth size="small" disabled={!columns.length}>
                            <InputLabel>X-Axis (Category)</InputLabel>
                            <Select value={xAxisKey} label="X-Axis (Category)" onChange={(e) => setXAxisKey(e.target.value)}>
                                {columns.map(col => <MenuItem key={col} value={col}>{col}</MenuItem>)}
                            </Select>
                        </FormControl>

                        <FormControl fullWidth size="small" disabled={!columns.length}>
                            <InputLabel>Y-Axis (Metrics)</InputLabel>
                            <Select
                                multiple
                                value={yAxisKeys}
                                onChange={handleYAxisChange}
                                input={<OutlinedInput label="Y-Axis (Metrics)" />}
                                renderValue={(selected) => (
                                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                                      {selected.map((value) => (
                                        <Chip key={value} label={value} size="small" color="primary" variant="outlined"/>
                                      ))}
                                    </Box>
                                )}
                            >
                                {columns.map(col => <MenuItem key={col} value={col}>{col}</MenuItem>)}
                            </Select>
                        </FormControl>

                        {/* Action Buttons */}
                        <Button 
                            variant="contained" 
                            color="secondary" 
                            startIcon={<DownloadIcon />} 
                            onClick={handleDownload}
                            disabled={!data.length}
                            sx={{ mt: 2 }}
                        >
                            Export as PNG
                        </Button>

                    </Paper>
                </Grid>

                {/* Chart Display Area */}
                <Grid item xs={12} md={8} lg={9}>
                    <Paper sx={{ p: 4, borderRadius: 3, border: '1px solid', borderColor: 'divider', height: '100%', minHeight: '750px', display: 'flex', flexDirection: 'column' }}>
                        <Typography variant="h5" fontWeight="bold" sx={{ mb: 4, fontFamily: 'monospace' }}>
                             Interactive Workspace
                        </Typography>
                        <Box sx={{ flexGrow: 1, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                            {renderChart()}
                        </Box>
                    </Paper>
                </Grid>
                
            </Grid>
        </Box>
    );
}
