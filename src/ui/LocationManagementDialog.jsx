import React, { useCallback, useEffect, useMemo, useState } from 'react';

import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from '@mui/material';

import { DataGrid } from '@mui/x-data-grid';

import { api } from '../lib/api.js';

export function LocationManagementDialog({ open, onClose, category }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState('');
  const [newName, setNewName] = useState('');
  const [savingNew, setSavingNew] = useState(false);
  const [editing, setEditing] = useState(null); // { id, name }
  const [savingEdit, setSavingEdit] = useState(false);
  const [dirty, setDirty] = useState(false);

  const loadLocations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (!category) {
        setRows([]);
        setError('Category is required to manage locations.');
        return;
      }

      const res = await api.get('/locations', {
        params: { includeInactive: 'true', category },
      });
      const list = (res.data.locations || []).map((l) => ({ ...l, id: l._id || l.id }));
      setRows(list);
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Failed to load locations');
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => {
    if (!open) return;
    setDirty(false);
    loadLocations();
    setSearch('');
    setNewName('');
    setSavingNew(false);
    setError(null);
    setEditing(null);
    setSavingEdit(false);
  }, [open, loadLocations]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => r.name?.toLowerCase().includes(q));
  }, [rows, search]);

  async function handleAdd() {
    if (!newName.trim()) return;
    if (!category) {
      setError('Cannot add location without a category.');
      return;
    }
    setSavingNew(true);
    setError(null);
    try {
      await api.post('/locations', { name: newName.trim(), category });
      setNewName('');
      setDirty(true);
      await loadLocations();
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Failed to add location');
    } finally {
      setSavingNew(false);
    }
  }

  const toggleActive = useCallback(
    async (row) => {
      setError(null);
      try {
        await api.put(`/locations/${row._id || row.id}`, {
          isActive: !row.isActive,
          category,
        });
        setDirty(true);
        await loadLocations();
      } catch (err) {
        setError(err?.response?.data?.message || err.message || 'Failed to update location');
      }
    },
    [category, loadLocations]
  );

  const startEdit = useCallback((row) => {
    setEditing({ id: row._id || row.id, name: row.name || '' });
  }, []);

  async function saveEdit() {
    if (!editing || !editing.name.trim()) return;
    setSavingEdit(true);
    setError(null);
    try {
      await api.put(`/locations/${editing.id}`, { name: editing.name.trim(), category });
      setEditing(null);
      setDirty(true);
      await loadLocations();
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Failed to update location');
    } finally {
      setSavingEdit(false);
    }
  }

  const columns = useMemo(
    () => [
      { field: 'name', headerName: 'Location', flex: 1, minWidth: 220 },
      {
        field: 'isActive',
        headerName: 'Active',
        minWidth: 220,
        sortable: false,
        filterable: false,
        renderCell: (params) => {
          const row = params.row;
          const active = Boolean(row.isActive);
          const label = active ? 'Deactivate' : 'Activate';
          return (
            <Stack direction="row" spacing={1} alignItems="center">
              <Typography variant="body2" color="text.secondary">
                {active ? 'Active' : 'Inactive'}
              </Typography>
              <Button
                variant="outlined"
                size="small"
                color={active ? 'error' : 'success'}
                onClick={() => toggleActive(row)}
              >
                {label}
              </Button>
            </Stack>
          );
        },
      },
      {
        field: 'actions',
        headerName: 'Actions',
        sortable: false,
        filterable: false,
        minWidth: 140,
        renderCell: (params) => {
          const row = params.row;
          return (
            <Stack direction="row" spacing={1}>
              <Button
                variant="text"
                size="small"
                onClick={() => startEdit(row)}
              >
                Edit
              </Button>
            </Stack>
          );
        },
      },
    ],
    [startEdit, toggleActive]
  );

  return (
    <Dialog open={open} onClose={() => onClose?.(dirty)} maxWidth="md" fullWidth>
      <DialogTitle>Locations</DialogTitle>
      <DialogContent dividers>
        {error ? (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        ) : null}

        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ mb: 2 }}>
          <TextField
            label="Search locations"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            fullWidth
          />
          <Box sx={{ flexShrink: 0, minWidth: { xs: '100%', md: 260 } }}>
            <Typography variant="caption" sx={{ mb: 0.5, display: 'block' }}>
              Add new location
            </Typography>
            <Stack direction="row" spacing={1}>
              <TextField
                size="small"
                placeholder="Location name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                fullWidth
              />
              <Button
                variant="contained"
                onClick={handleAdd}
                disabled={savingNew || !newName.trim()}
              >
                Add
              </Button>
            </Stack>
          </Box>
        </Stack>

        <Box sx={{ height: 400 }}>
          <DataGrid
            rows={filteredRows}
            columns={columns}
            loading={loading}
            disableRowSelectionOnClick
            pageSizeOptions={[10, 25, 50]}
            initialState={{ pagination: { paginationModel: { pageSize: 10, page: 0 } } }}
          />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={() => onClose?.(dirty)}>Close</Button>
      </DialogActions>
      {editing ? (
        <Dialog
          open
          onClose={() => setEditing(null)}
          maxWidth="xs"
          fullWidth
        >
          <DialogTitle>Edit location</DialogTitle>
          <DialogContent dividers>
            <TextField
              label="Location name"
              fullWidth
              margin="normal"
              value={editing.name}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setEditing(null)} disabled={savingEdit}>
              Cancel
            </Button>
            <Button
              variant="contained"
              onClick={saveEdit}
              disabled={savingEdit || !editing.name.trim()}
            >
              Save
            </Button>
          </DialogActions>
        </Dialog>
      ) : null}
    </Dialog>
  );
}
