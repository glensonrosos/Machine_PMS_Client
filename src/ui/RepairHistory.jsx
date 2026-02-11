import React, { useCallback, useEffect, useMemo, useState } from 'react';

import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import AddIcon from '@mui/icons-material/Add';
import RefreshIcon from '@mui/icons-material/Refresh';
import { DataGrid } from '@mui/x-data-grid';

import { api } from '../lib/api.js';

function formatDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.toLocaleDateString()} ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

function formatDowntime(value) {
  if (value == null) return '';
  const n = Number(value);
  if (Number.isNaN(n) || n <= 0) return '0';
  return n.toFixed(1).replace(/\.0$/, '');
}

const pageSizeOptions = [5, 10, 25];

export function RepairHistory({ category, equipmentId }) {
  const [expanded, setExpanded] = useState(false);
  const [search, setSearch] = useState('');
  const [pageModel, setPageModel] = useState({ page: 0, pageSize: 5 });
  const [rows, setRows] = useState([]);
  const [rowCount, setRowCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ technicians: '', description: '', occurredAt: '', downtimeHours: '', remarks: '' });
  const [formErrors, setFormErrors] = useState({});
  const [latestEntry, setLatestEntry] = useState(null);

  const columns = useMemo(
    () => [
      { field: 'technicians', headerName: 'Technicians', flex: 1, minWidth: 160 },
      { field: 'description', headerName: 'Description', flex: 1, minWidth: 200 },
      {
        field: 'occurredAt',
        headerName: 'Time & Date',
        minWidth: 180,
        valueGetter: (params) => (params.row?.occurredAt ? new Date(params.row.occurredAt) : null),
        renderCell: (params) => formatDateTime(params.row?.occurredAt),
      },
      {
        field: 'downtimeHours',
        headerName: 'Downtime (hrs)',
        minWidth: 140,
        renderCell: (params) => formatDowntime(params.row?.downtimeHours),
      },
      { field: 'remarks', headerName: 'Remarks', flex: 1, minWidth: 180 },
    ],
    []
  );

  const fetchLogs = useCallback(async () => {
    if (!equipmentId || !expanded) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/equipment/${category}/${equipmentId}/repair-logs`, {
        params: {
          q: search || undefined,
          page: pageModel.page + 1,
          pageSize: pageModel.pageSize,
        },
      });
      setRows((res.data.rows || []).map((row) => ({ ...row, id: row._id || row.id })));
      setRowCount(res.data.total || 0);
      setLatestEntry(res.data.lastEntry || null);
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Failed to load repair history');
    } finally {
      setLoading(false);
    }
  }, [category, equipmentId, expanded, pageModel.page, pageModel.pageSize, search]);

  useEffect(() => {
    if (expanded) {
      fetchLogs();
    }
  }, [expanded, fetchLogs]);

  useEffect(() => {
    setPageModel((prev) => {
      if (prev.page === 0) return prev;
      return { ...prev, page: 0 };
    });
  }, [search]);

  function resetForm() {
    setForm({ technicians: '', description: '', occurredAt: '', downtimeHours: '', remarks: '' });
    setFormErrors({});
  }

  function setField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setFormErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function validateForm() {
    const errors = {};
    if (!form.technicians || !form.technicians.trim()) {
      errors.technicians = 'Technicians is required';
    }
    if (!form.description || !form.description.trim()) {
      errors.description = 'Description is required';
    }
    if (!form.occurredAt) {
      errors.occurredAt = 'Time and Date is required';
    }
    if (form.downtimeHours === '' || form.downtimeHours == null) {
      errors.downtimeHours = 'Downtime (hrs) is required';
    } else {
      const n = Number(form.downtimeHours);
      if (Number.isNaN(n) || n < 0) {
        errors.downtimeHours = 'Downtime must be zero or a positive number';
      }
    }
    return errors;
  }

  async function handleSave() {
    if (!equipmentId) return;
    setSaving(true);
    setError(null);
    try {
      const errors = validateForm();
      setFormErrors(errors);
      if (Object.keys(errors).length) {
        setError('Please fill in all required repair fields.');
        return;
      }

      await api.post(`/equipment/${category}/${equipmentId}/repair-logs`, {
        ...form,
        occurredAt: form.occurredAt,
        downtimeHours: Number(form.downtimeHours),
      });
      setOpenDialog(false);
      resetForm();
      await fetchLogs();
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Failed to save repair');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Box>
      <Button
        variant="outlined"
        fullWidth
        onClick={() => setExpanded((prev) => !prev)}
        startIcon={<ExpandMoreIcon sx={{ transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 150ms' }} />}
        sx={{ justifyContent: 'flex-start' }}
      >
        Repair History
      </Button>

      <Accordion expanded={expanded} onChange={(_e, next) => setExpanded(next)} elevation={0} square sx={{ bgcolor: 'transparent' }}>
        <AccordionSummary sx={{ display: 'none' }} />
        <AccordionDetails sx={{ px: 0 }}>
          <Stack spacing={2}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems={{ xs: 'stretch', sm: 'center' }}>
              <TextField
                size="small"
                placeholder="Search..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    setPageModel((prev) => ({ ...prev, page: 0 }));
                    fetchLogs();
                  }
                }}
                sx={{ minWidth: { xs: '100%', sm: 200 } }}
              />
              <IconButton onClick={fetchLogs} size="small" disabled={loading}>
                <RefreshIcon fontSize="small" />
              </IconButton>
              <Button variant="contained" size="small" startIcon={<AddIcon />} onClick={() => setOpenDialog(true)}>
                Repair
              </Button>
            </Stack>

            {latestEntry ? (
              <Box
                sx={{
                  px: 2,
                  py: 1.5,
                  borderRadius: 2,
                  backgroundColor: 'rgba(9, 22, 34, 0.05)',
                  border: '1px solid rgba(9, 22, 34, 0.08)',
                  display: 'flex',
                  flexDirection: { xs: 'column', sm: 'row' },
                  gap: 1,
                }}
              >
                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                  Last repair added by{' '}
                  {latestEntry.name || latestEntry.email || 'Unknown user'}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {latestEntry.timestamp ? formatDateTime(latestEntry.timestamp) : ''}
                </Typography>
              </Box>
            ) : null}

            {error ? (
              <Alert severity="error" onClose={() => setError(null)}>
                {error}
              </Alert>
            ) : null}

            <Box sx={{ height: 320 }}>
              <DataGrid
                rows={rows}
                columns={columns}
                loading={loading}
                pagination
                paginationMode="server"
                paginationModel={pageModel}
                onPaginationModelChange={setPageModel}
                rowCount={rowCount}
                pageSizeOptions={pageSizeOptions}
                disableRowSelectionOnClick
              />
            </Box>
          </Stack>
        </AccordionDetails>
      </Accordion>

      <Dialog
        open={openDialog}
        onClose={() => {
          setOpenDialog(false);
          resetForm();
        }}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Add Repair</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Technicians"
              value={form.technicians}
              onChange={(e) => setField('technicians', e.target.value)}
              fullWidth
              required
              error={Boolean(formErrors.technicians)}
              helperText={formErrors.technicians}
            />
            <TextField
              label="Description"
              value={form.description}
              onChange={(e) => setField('description', e.target.value)}
              fullWidth
              multiline
              minRows={2}
              required
              error={Boolean(formErrors.description)}
              helperText={formErrors.description}
            />
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <TextField
                  label="Time and Date"
                  type="datetime-local"
                  InputLabelProps={{ shrink: true }}
                  value={form.occurredAt}
                  onChange={(e) => setField('occurredAt', e.target.value)}
                  fullWidth
                  required
                  error={Boolean(formErrors.occurredAt)}
                  helperText={formErrors.occurredAt}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  label="Downtime (hrs)"
                  type="number"
                  inputProps={{ min: 0, step: 0.5 }}
                  value={form.downtimeHours}
                  onChange={(e) => setField('downtimeHours', e.target.value)}
                  fullWidth
                  required
                  error={Boolean(formErrors.downtimeHours)}
                  helperText={formErrors.downtimeHours}
                />
              </Grid>
            </Grid>
            <TextField
              label="Remarks"
              value={form.remarks}
              onChange={(e) => setField('remarks', e.target.value)}
              fullWidth
              multiline
              minRows={2}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setOpenDialog(false);
              resetForm();
            }}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button variant="contained" onClick={handleSave} disabled={saving}>
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
