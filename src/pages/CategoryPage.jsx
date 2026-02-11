import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';

import {
  Box,
  Button,
  Checkbox,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  FormControl,
  FormControlLabel,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';

import { DataGrid } from '@mui/x-data-grid';

import { api } from '../lib/api.js';
import { categoryLabel } from '../lib/categories.js';
import { useAuth } from '../state/auth.jsx';
import { getColumnsForCategory, normalizeRowId } from '../ui/categoryConfig.js';
import { EquipmentDialog } from '../ui/EquipmentDialog.jsx';
import { LocationManagementDialog } from '../ui/LocationManagementDialog.jsx';
import * as XLSX from 'xlsx';

function toDateInputValue(d) {
  if (!d) return '';
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return '';
  const yyyy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function isOverdue(nextPmsDate) {
  if (!nextPmsDate) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const d = new Date(nextPmsDate);
  d.setHours(0, 0, 0, 0);
  if (Number.isNaN(d.getTime())) return false;
  // Consider PMS due when nextPmsDate is today or earlier
  return d <= today;
}

export default function CategoryPage() {
  const { category } = useParams();
  const { role } = useAuth();

  const isAdmin = role === 'admin';

  const [rows, setRows] = useState([]);
  const [rowCount, setRowCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const [q, setQ] = useState('');
  const [locationId, setLocationId] = useState('');
  const [locations, setLocations] = useState([]);

  const [lastFrom, setLastFrom] = useState('');
  const [lastTo, setLastTo] = useState('');
  const [nextFrom, setNextFrom] = useState('');
  const [nextTo, setNextTo] = useState('');
  const [showActiveOnly, setShowActiveOnly] = useState(true);

  const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: 25 });

  const [equipmentDialogOpen, setEquipmentDialogOpen] = useState(false);
  const [locationDialogOpen, setLocationDialogOpen] = useState(false);
  const [selectedRow, setSelectedRow] = useState(null);

  const [historyOpen, setHistoryOpen] = useState(false);
  const [histSearch, setHistSearch] = useState('');
  const [histPageModel, setHistPageModel] = useState({ page: 0, pageSize: 10 });
  const [histRows, setHistRows] = useState([]);
  const [histRowCount, setHistRowCount] = useState(0);
  const [histLoading, setHistLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    if (!category) {
      setLocations([]);
      return () => {
        mounted = false;
      };
    }

    api
      .get('/locations', { params: { category } })
      .then((res) => {
        if (!mounted) return;
        setLocations(res.data.locations || []);
      })
      .catch(() => {
        if (!mounted) return;
        setLocations([]);
      });

    return () => {
      mounted = false;
    };
  }, [category]);

  const fetchRows = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/equipment/${category}`, {
        params: {
          q: q || undefined,
          locationId: locationId || undefined,
          lastFrom: lastFrom || undefined,
          lastTo: lastTo || undefined,
          nextFrom: nextFrom || undefined,
          nextTo: nextTo || undefined,
          status: showActiveOnly ? 'active' : undefined,
          page: paginationModel.page + 1,
          pageSize: paginationModel.pageSize,
          sortField: 'updatedAt',
          sortDir: 'desc',
        },
      });

      const list = (res.data.rows || []).map(normalizeRowId);
      setRows(list);
      setRowCount(res.data.total || 0);
    } finally {
      setLoading(false);
    }
  }, [
    category,
    lastFrom,
    lastTo,
    locationId,
    nextFrom,
    nextTo,
    paginationModel.page,
    paginationModel.pageSize,
    q,
    showActiveOnly,
  ]);

  const fetchCategoryHistory = useCallback(async () => {
    if (!historyOpen) return;
    setHistLoading(true);
    try {
      const res = await api.get(`/equipment/${category}/repair-logs`, {
        params: {
          q: histSearch || undefined,
          page: histPageModel.page + 1,
          pageSize: histPageModel.pageSize,
        },
      });
      const list = (res.data.rows || []).map((r) => ({ id: r._id || r.id, ...r }));
      setHistRows(list);
      setHistRowCount(res.data.total || 0);
    } finally {
      setHistLoading(false);
    }
  }, [category, histPageModel.page, histPageModel.pageSize, histSearch, historyOpen]);

  useEffect(() => {
    if (historyOpen) fetchCategoryHistory();
  }, [historyOpen, fetchCategoryHistory]);

  useEffect(() => {
    if (historyOpen) fetchCategoryHistory();
  }, [histPageModel, historyOpen, fetchCategoryHistory]);

  const histColumns = useMemo(
    () => [
      { field: 'technicians', headerName: 'Technicians', flex: 1, minWidth: 160 },
      { field: 'description', headerName: 'Description', flex: 1, minWidth: 220 },
      {
        field: 'occurredAt',
        headerName: 'Time & Date',
        minWidth: 180,
        renderCell: (params) => {
          const v = params.row?.occurredAt ? new Date(params.row.occurredAt) : null;
          return v && !Number.isNaN(v.getTime()) ? v.toLocaleString() : '';
        },
      },
      { field: 'downtimeHours', headerName: 'Downtime (hrs)', minWidth: 140 },
      { field: 'remarks', headerName: 'Remarks', flex: 1, minWidth: 180 },
    ],
    []
  );

  async function handleExportXlsx() {
    try {
      const pageSize = 200;
      let page = 1;
      let total = Infinity;
      const allRows = [];
      while ((page - 1) * pageSize < total) {
        const res = await api.get(`/equipment/${category}`, {
          params: {
            q: q || undefined,
            locationId: locationId || undefined,
            lastFrom: lastFrom || undefined,
            lastTo: lastTo || undefined,
            nextFrom: nextFrom || undefined,
            nextTo: nextTo || undefined,
            status: showActiveOnly ? 'active' : undefined,
            page,
            pageSize,
            sortField: 'updatedAt',
            sortDir: 'desc',
          },
        });
        const rowsPage = (res.data.rows || []).map((r) => ({ ...r }));
        total = res.data.total || rowsPage.length;
        allRows.push(...rowsPage);
        page += 1;
        if (!rowsPage.length) break;
      }

      // Flatten nested fields
      const flat = allRows.map((r) => ({
        ...r,
        location: r.location?.name || r.location || '',
        lastEditedBy: r.lastEditedBy?.name || r.lastEditedBy?.email || '',
        dateInstalled: r.dateInstalled ? new Date(r.dateInstalled).toLocaleDateString() : '',
        lastPmsDate: r.lastPmsDate ? new Date(r.lastPmsDate).toLocaleDateString() : '',
        nextPmsDate: r.nextPmsDate ? new Date(r.nextPmsDate).toLocaleDateString() : '',
        createdAt: r.createdAt ? new Date(r.createdAt).toLocaleString() : '',
        updatedAt: r.updatedAt ? new Date(r.updatedAt).toLocaleString() : '',
      }));

      // Build a superset of keys for full dataset and exclude specific fields
      const excluded = new Set(['_id', '__v', 'createdAt', 'updatedAt']);
      const allKeys = Array.from(
        flat.reduce((set, row) => {
          Object.keys(row).forEach((k) => {
            if (!excluded.has(k)) set.add(k);
          });
          return set;
        }, new Set())
      );

      // Pretty label generator (covers all categories, with overrides)
      const labelOverrides = {
        brand: 'Brand',
        serialNumber: 'Serial Number',
        type: 'Type',
        capacity: 'Capacity',
        powerSupply: 'Power Supply',
        refrigerant: 'Refrigerant',
        rpm: 'RPM',
        airDelivery: 'Air Delivery',
        cfm: 'CFM',
        psi: 'PSI',
        tankSize: 'Tank Size',
        brandGenerator: 'Generator Brand',
        brandEngine: 'Engine Brand',
        fuelType: 'Fuel Type',
        powerOutputKw: 'Power Output (kW)',
        registrationNumber: 'Registration Number',
        cylinderDiameter: 'Cylinder Diameter',
        plateSize: 'Plate Size',
        motor: 'Motor',
        power: 'Power',
        maxPressure: 'Max Pressure',
        location: 'Location',
        lastEditedBy: 'Last Edited By',
        dateInstalled: 'Date Installed',
        lastPmsDate: 'Last PMS Date',
        nextPmsDate: 'Next PMS Date',
        status: 'Status',
        remarks: 'Remarks',
      };
      const toTitle = (s) => s.replace(/[_-]+/g, ' ').replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .replace(/\s+/g, ' ') // normalize spaces
        .trim()
        .split(' ')
        .map((w) => (w.toUpperCase() === 'PMS' ? 'PMS' : w.charAt(0).toUpperCase() + w.slice(1)))
        .join(' ');
      const labelFor = (k) => labelOverrides[k] || toTitle(k);

      const headerLabels = allKeys.map(labelFor);

      // Remap each row to use pretty header labels as keys so exported headers are formatted
      const data = flat.map((row) => {
        const obj = {};
        allKeys.forEach((k) => {
          obj[labelFor(k)] = row[k] == null ? '' : row[k];
        });
        return obj;
      });

      const ws = XLSX.utils.json_to_sheet(data, { header: headerLabels });
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Equipment');
      const label = categoryLabel(category) || 'Category';
      XLSX.writeFile(wb, `${label}-equipment.xlsx`);
    } catch (e) {
      // No-op: rely on UI to surface errors if needed
      // eslint-disable-next-line no-console
      console.error('Export failed', e);
    }
  }

  useEffect(() => {
    fetchRows();
  }, [fetchRows]);

  const columns = useMemo(() => getColumnsForCategory(category), [category]);

  function openEdit(row) {
    setSelectedRow(row);
    setEquipmentDialogOpen(true);
  }

  function openAdd() {
    if (!isAdmin) return;
    setSelectedRow(null);
    setEquipmentDialogOpen(true);
  }

  const title = categoryLabel(category);

  return (
    <Stack spacing={3}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        justifyContent="space-between"
      >
        <Box>
          <Typography variant="overline" sx={{ letterSpacing: 3, color: 'text.secondary' }}>
            Equipment Category
          </Typography>
          <Typography variant="h4" sx={{ fontWeight: 700 }}>
            {title}
          </Typography>
        </Box>
        {isAdmin ? (
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} width={{ xs: '100%', sm: 'auto' }}>
            <Button variant="outlined" color="inherit" onClick={() => setLocationDialogOpen(true)} sx={{ borderRadius: 999 }}>
              Manage Locations
            </Button>
            <Button variant="outlined" color="inherit" onClick={() => setHistoryOpen(true)} sx={{ borderRadius: 999 }}>
              View Repair History
            </Button>
            <Button variant="outlined" color="inherit" onClick={handleExportXlsx} sx={{ borderRadius: 999 }}>
              Export .xlsx
            </Button>
            <Button variant="contained" onClick={openAdd} sx={{ borderRadius: 999 }}>
              Add Equipment
            </Button>
          </Stack>
        ) : null}
      </Stack>

      <Paper
        elevation={0}
        sx={{
          px: { xs: 2, sm: 3 },
          py: { xs: 2, sm: 3 },
          backgroundColor: 'rgba(255,255,255,0.9)',
          borderRadius: 3,
          boxShadow: '0 12px 30px rgba(8, 23, 37, 0.12)',
          backdropFilter: 'blur(6px)',
        }}
      >
        <Stack spacing={2}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
            <TextField
              label="Search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              fullWidth
              placeholder="Search by brand, serial number, type, or remarks"
            />

            <FormControl fullWidth>
              <InputLabel>Location</InputLabel>
              <Select
                label="Location"
                value={locationId}
                onChange={(e) => setLocationId(e.target.value)}
              >
                <MenuItem value="">
                  <em>All</em>
                </MenuItem>
                {locations.map((l) => (
                  <MenuItem key={l._id} value={l._id}>
                    {l.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControlLabel
              control={<Checkbox checked={showActiveOnly} onChange={(e) => setShowActiveOnly(e.target.checked)} />}
              label="Active only"
              sx={{ flexShrink: 0, alignSelf: { xs: 'flex-start', md: 'center' }, mt: { xs: 1, md: 0 } }}
            />
          </Stack>

          <Divider sx={{ borderStyle: 'dashed', borderColor: 'rgba(12, 26, 42, 0.12)' }} />

          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
            <TextField
              label="Last PMS From"
              type="date"
              InputLabelProps={{ shrink: true }}
              value={lastFrom}
              onChange={(e) => setLastFrom(e.target.value)}
              fullWidth
            />
            <TextField
              label="Last PMS To"
              type="date"
              InputLabelProps={{ shrink: true }}
              value={lastTo}
              onChange={(e) => setLastTo(e.target.value)}
              fullWidth
            />
            <TextField
              label="Next PMS From"
              type="date"
              InputLabelProps={{ shrink: true }}
              value={nextFrom}
              onChange={(e) => setNextFrom(e.target.value)}
              fullWidth
            />
            <TextField
              label="Next PMS To"
              type="date"
              InputLabelProps={{ shrink: true }}
              value={nextTo}
              onChange={(e) => setNextTo(e.target.value)}
              fullWidth
            />
          </Stack>
        </Stack>
      </Paper>

      <Paper
        elevation={0}
        sx={{
          p: 0,
          height: 650,
          borderRadius: 3,
          overflow: 'hidden',
          backgroundColor: 'rgba(255,255,255,0.95)',
          boxShadow: '0 20px 45px rgba(8, 23, 37, 0.18)',
        }}
      >
        <DataGrid
          rows={rows}
          columns={columns}
          loading={loading}
          pagination
          paginationMode="server"
          rowCount={rowCount}
          paginationModel={paginationModel}
          onPaginationModelChange={setPaginationModel}
          pageSizeOptions={[10, 25, 50, 100]}
          disableRowSelectionOnClick
          onRowDoubleClick={(params) => openEdit(params.row)}
          getRowClassName={(params) => (isOverdue(params.row.nextPmsDate) ? 'row-overdue' : '')}
          sx={{
            border: 'none',
            '& .row-overdue': {
              bgcolor: 'rgba(244, 67, 54, 0.10)',
            },
          }}
        />
      </Paper>

      <EquipmentDialog
        open={equipmentDialogOpen}
        onClose={() => setEquipmentDialogOpen(false)}
        category={category}
        locations={locations}
        isAdmin={isAdmin}
        initialValue={
          selectedRow
            ? selectedRow
            : {
                location: locationId || '',
                lastPmsDate: '',
                nextPmsDate: toDateInputValue(new Date()),
                status: 'active',
              }
        }
        onSaved={async () => {
          setEquipmentDialogOpen(false);
          await fetchRows();
        }}
      />

      <Dialog open={historyOpen} onClose={() => setHistoryOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Repair History - {title}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ xs: 'stretch', sm: 'center' }}>
              <TextField
                size="small"
                placeholder="Search technicians, description, downtime, or remarks"
                value={histSearch}
                onChange={(e) => setHistSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    setHistPageModel((p) => ({ ...p, page: 0 }));
                    fetchCategoryHistory();
                  }
                }}
                fullWidth
              />
              <Button variant="outlined" size="small" onClick={fetchCategoryHistory} disabled={histLoading}>
                Search
              </Button>
            </Stack>

            <Box sx={{ height: 480 }}>
              <DataGrid
                rows={histRows}
                columns={histColumns}
                loading={histLoading}
                pagination
                paginationMode="server"
                paginationModel={histPageModel}
                onPaginationModelChange={setHistPageModel}
                rowCount={histRowCount}
                pageSizeOptions={[10, 25, 50]}
                disableRowSelectionOnClick
              />
            </Box>
          </Stack>
        </DialogContent>
      </Dialog>

      <LocationManagementDialog
        open={locationDialogOpen}
        category={category}
        onClose={async (changed) => {
          setLocationDialogOpen(false);
          if (!category) return;
          if (!changed) return;
          try {
            const res = await api.get('/locations', { params: { category } });
            setLocations(res.data.locations || []);
          } catch {
            setLocations([]);
          }
        }}
      />
    </Stack>
  );
}
