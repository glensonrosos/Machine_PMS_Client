import React, { useEffect, useMemo, useState } from 'react';

import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormHelperText,
  Grid,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Stack,
} from '@mui/material';

import { api } from '../lib/api.js';
import { RepairHistory } from './RepairHistory.jsx';
import { categoryLabel } from '../lib/categories.js';

const REQUIRED_ERROR = 'This field is required';

function toInputDate(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function normalizeForm(category, initialValue) {
  const v = initialValue || {};

  if (category === 'generator') {
    const result = {
      brandGenerator: v.brandGenerator || '',
      brandEngine: v.brandEngine || '',
      serialNumber: v.serialNumber || '',
      type: v.type || '',
      capacity: v.capacity || '',
      fuelType: v.fuelType || '',
      powerOutputKw: v.powerOutputKw || '',
      rpm: v.rpm || '',
      dateInstalled: toInputDate(v.dateInstalled),
      location: typeof v.location === 'object' ? v.location?._id || '' : v.location || '',
      lastPmsDate: toInputDate(v.lastPmsDate),
      nextPmsDate: toInputDate(v.nextPmsDate),
      remarks: v.remarks || '',
      status: v.status || 'active',
    };

    if ((result.status || '').toString().trim().toLowerCase() === 'inactive') {
      result.nextPmsDate = '';
    }

    return result;
  }

  if (category === 'melamine') {
    const result = {
      brand: v.brand || '',
      serialNumber: v.serialNumber || '',
      type: v.type || '',
      registrationNumber: v.registrationNumber || '',
      powerSupply: v.powerSupply || '',
      cylinderDiameter: v.cylinderDiameter || '',
      plateSize: v.plateSize || '',
      motor: v.motor || '',
      power: v.power || '',
      maxPressure: v.maxPressure || '',
      dateInstalled: toInputDate(v.dateInstalled),
      location: typeof v.location === 'object' ? v.location?._id || '' : v.location || '',
      lastPmsDate: toInputDate(v.lastPmsDate),
      nextPmsDate: toInputDate(v.nextPmsDate),
      remarks: v.remarks || '',
      status: v.status || 'active',
    };

    if ((result.status || '').toString().trim().toLowerCase() === 'inactive') {
      result.nextPmsDate = '';
    }

    return result;
  }

  const result = {
    brand: v.brand || '',
    serialNumber: v.serialNumber || '',
    type: v.type || '',
    capacity: v.capacity || '',
    powerSupply: v.powerSupply || '',
    ...(category === 'air-condition' ? { refrigerant: v.refrigerant || '' } : {}),
    ...(category === 'pump' ? { rpm: v.rpm || '' } : {}),
    ...(category === 'exhaust-fan' ? { rpm: v.rpm || '', airDelivery: v.airDelivery || '' } : {}),
    ...(category === 'compressor' ? { cfm: v.cfm || '', psi: v.psi || '', tankSize: v.tankSize || '' } : {}),
    dateInstalled: toInputDate(v.dateInstalled),
    location: typeof v.location === 'object' ? v.location?._id || '' : v.location || '',
    lastPmsDate: toInputDate(v.lastPmsDate),
    nextPmsDate: toInputDate(v.nextPmsDate),
    remarks: v.remarks || '',
    status: v.status || 'active',
  };

  if ((result.status || '').toString().trim().toLowerCase() === 'inactive') {
    result.nextPmsDate = '';
  }

  return result;
}

export function EquipmentDialog({ open, onClose, category, locations, isAdmin, initialValue, onSaved }) {
  const [form, setForm] = useState(() => normalizeForm(category, initialValue));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [validationErrors, setValidationErrors] = useState({});

  const isEdit = Boolean(initialValue?._id);

  useEffect(() => {
    setForm(normalizeForm(category, initialValue));
    setError(null);
    setSaving(false);
    setValidationErrors({});
  }, [category, initialValue, open]);

  const title = useMemo(() => {
    const base = categoryLabel(category);
    return isEdit ? `Edit ${base}` : `Add ${base}`;
  }, [category, isEdit]);

  function setField(name, value) {
    setForm((prev) => {
      let next = { ...prev, [name]: value };
      if (name === 'status') {
        const normalized = (value || '').toString().trim().toLowerCase();
        if (normalized === 'inactive') {
          next = { ...next, nextPmsDate: '' };
        }
      }
      return next;
    });
    setValidationErrors((prev) => {
      if (!prev[name]) {
        if (name === 'status' && prev.nextPmsDate) {
          const nextErrors = { ...prev };
          delete nextErrors.nextPmsDate;
          return nextErrors;
        }
        return prev;
      }
      const nextErrors = { ...prev };
      delete nextErrors[name];
      if (name === 'status' && nextErrors.nextPmsDate) {
        delete nextErrors.nextPmsDate;
      }
      return nextErrors;
    });
  }

  function validateRequiredFields() {
    const errors = {};

    const require = (field) => {
      if (!form[field] || String(form[field]).trim() === '') {
        errors[field] = REQUIRED_ERROR;
      }
    };

    const requireDate = (field) => {
      if (!form[field]) {
        errors[field] = REQUIRED_ERROR;
      }
    };

    if (category === 'generator') {
      ['brandGenerator', 'brandEngine', 'serialNumber', 'type', 'capacity', 'fuelType', 'powerOutputKw', 'rpm'].forEach(require);
    } else if (category === 'melamine') {
      [
        'brand',
        'serialNumber',
        'type',
        'registrationNumber',
        'powerSupply',
        'cylinderDiameter',
        'plateSize',
        'motor',
        'power',
        'maxPressure',
      ].forEach(require);
    } else {
      ['brand', 'serialNumber', 'type'].forEach(require);
      if (['pump', 'air-condition', 'exhaust-fan', 'compressor'].includes(category)) {
        require('capacity');
        require('powerSupply');
      }
      if (category === 'air-condition') require('refrigerant');
      if (category === 'pump') require('rpm');
      if (category === 'exhaust-fan') {
        require('rpm');
        require('airDelivery');
      }
      if (category === 'compressor') {
        require('cfm');
        require('psi');
        require('tankSize');
      }
    }

    requireDate('dateInstalled');
    if (!form.location) {
      errors.location = REQUIRED_ERROR;
    }
    requireDate('lastPmsDate');
    const normalizedStatus = (form.status || '').toString().trim().toLowerCase();
    if (!normalizedStatus) {
      errors.status = REQUIRED_ERROR;
    }
    const parseDate = (value) => {
      if (!value) return null;
      const d = new Date(value);
      return Number.isNaN(d.getTime()) ? null : d;
    };

    const installedDate = parseDate(form.dateInstalled);
    const lastDate = parseDate(form.lastPmsDate);
    const nextDate = parseDate(form.nextPmsDate);

    const isInactive = normalizedStatus === 'inactive';
    if (isInactive) {
      if (form.nextPmsDate) {
        errors.nextPmsDate = 'Inactive equipment cannot have a next PMS date.';
      }
    } else {
      requireDate('nextPmsDate');
    }

    if (installedDate && lastDate && lastDate < installedDate) {
      errors.lastPmsDate = 'Last PMS must be on or after the install date.';
    }

    if (!isInactive && lastDate && nextDate && nextDate < lastDate) {
      errors.nextPmsDate = 'Next PMS must be on or after the last PMS date.';
    }

    return errors;
  }

  async function onSubmit() {
    const errors = validateRequiredFields();
    setValidationErrors(errors);
    if (Object.keys(errors).length) {
      setError('Please fill in all required fields.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      if (isEdit) {
        await api.put(`/equipment/${category}/${initialValue._id}`, form);
      } else {
        await api.post(`/equipment/${category}`, form);
      }
      await onSaved?.();
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  const readOnly = !isAdmin;

  const lastEditedLabel = useMemo(() => {
    if (!initialValue?.updatedAt) return null;
    const date = new Date(initialValue.updatedAt);
    if (Number.isNaN(date.getTime())) return null;
    const editor = initialValue.lastEditedBy;
    const editorName = editor?.name || editor?.email || (typeof editor === 'string' ? editor : null) || 'Unknown';
    return `Last edited ${date.toLocaleString()} by ${editorName}`;
  }, [initialValue?.updatedAt, initialValue?.lastEditedBy]);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent dividers>
        {error ? <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert> : null}

        <Stack spacing={3} sx={{ mt: 1 }}>
          <Box>
            <Grid container spacing={2}>
              {category === 'generator' ? (
                <>
                  <Grid item xs={12} md={6}>
                    <TextField
                      label="Brand (Generator)"
                      fullWidth
                      required
                      value={form.brandGenerator}
                      onChange={(e) => setField('brandGenerator', e.target.value)}
                      disabled={readOnly}
                      error={Boolean(validationErrors.brandGenerator)}
                      helperText={validationErrors.brandGenerator}
                    />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <TextField
                      label="Brand (Engine)"
                      fullWidth
                      required
                      value={form.brandEngine}
                      onChange={(e) => setField('brandEngine', e.target.value)}
                      disabled={readOnly}
                      error={Boolean(validationErrors.brandEngine)}
                      helperText={validationErrors.brandEngine}
                    />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <TextField
                      label="Serial Number"
                      fullWidth
                      required
                      value={form.serialNumber}
                      onChange={(e) => setField('serialNumber', e.target.value)}
                      disabled={readOnly}
                      error={Boolean(validationErrors.serialNumber)}
                      helperText={validationErrors.serialNumber}
                    />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <TextField
                      label="Type"
                      fullWidth
                      required
                      value={form.type}
                      onChange={(e) => setField('type', e.target.value)}
                      disabled={readOnly}
                      error={Boolean(validationErrors.type)}
                      helperText={validationErrors.type}
                    />
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <TextField
                      label="Capacity"
                      fullWidth
                      required
                      value={form.capacity}
                      onChange={(e) => setField('capacity', e.target.value)}
                      disabled={readOnly}
                      error={Boolean(validationErrors.capacity)}
                      helperText={validationErrors.capacity}
                    />
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <TextField
                      label="Fuel Type"
                      fullWidth
                      required
                      value={form.fuelType}
                      onChange={(e) => setField('fuelType', e.target.value)}
                      disabled={readOnly}
                      error={Boolean(validationErrors.fuelType)}
                      helperText={validationErrors.fuelType}
                    />
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <TextField
                      label="Power Output (kW)"
                      fullWidth
                      required
                      value={form.powerOutputKw}
                      onChange={(e) => setField('powerOutputKw', e.target.value)}
                      disabled={readOnly}
                      error={Boolean(validationErrors.powerOutputKw)}
                      helperText={validationErrors.powerOutputKw}
                    />
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <TextField
                      label="RPM"
                      fullWidth
                      required
                      value={form.rpm}
                      onChange={(e) => setField('rpm', e.target.value)}
                      disabled={readOnly}
                      error={Boolean(validationErrors.rpm)}
                      helperText={validationErrors.rpm}
                    />
                  </Grid>
                </>
              ) : category === 'melamine' ? (
                <>
                  <Grid item xs={12} md={6}>
                    <TextField
                      label="Brand"
                      fullWidth
                      required
                      value={form.brand}
                      onChange={(e) => setField('brand', e.target.value)}
                      disabled={readOnly}
                      error={Boolean(validationErrors.brand)}
                      helperText={validationErrors.brand}
                    />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <TextField
                      label="Serial Number"
                      fullWidth
                      required
                      value={form.serialNumber}
                      onChange={(e) => setField('serialNumber', e.target.value)}
                      disabled={readOnly}
                      error={Boolean(validationErrors.serialNumber)}
                      helperText={validationErrors.serialNumber}
                    />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <TextField
                      label="Type"
                      fullWidth
                      required
                      value={form.type}
                      onChange={(e) => setField('type', e.target.value)}
                      disabled={readOnly}
                      error={Boolean(validationErrors.type)}
                      helperText={validationErrors.type}
                    />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <TextField
                      label="Reg. No"
                      fullWidth
                      required
                      value={form.registrationNumber}
                      onChange={(e) => setField('registrationNumber', e.target.value)}
                      disabled={readOnly}
                      error={Boolean(validationErrors.registrationNumber)}
                      helperText={validationErrors.registrationNumber}
                    />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <TextField
                      label="Power Supply"
                      fullWidth
                      required
                      value={form.powerSupply}
                      onChange={(e) => setField('powerSupply', e.target.value)}
                      disabled={readOnly}
                      error={Boolean(validationErrors.powerSupply)}
                      helperText={validationErrors.powerSupply}
                    />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <TextField
                      label="Cylinder Dia"
                      fullWidth
                      required
                      value={form.cylinderDiameter}
                      onChange={(e) => setField('cylinderDiameter', e.target.value)}
                      disabled={readOnly}
                      error={Boolean(validationErrors.cylinderDiameter)}
                      helperText={validationErrors.cylinderDiameter}
                    />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <TextField
                      label="Plate Size"
                      fullWidth
                      required
                      value={form.plateSize}
                      onChange={(e) => setField('plateSize', e.target.value)}
                      disabled={readOnly}
                      error={Boolean(validationErrors.plateSize)}
                      helperText={validationErrors.plateSize}
                    />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <TextField
                      label="Motor"
                      fullWidth
                      required
                      value={form.motor}
                      onChange={(e) => setField('motor', e.target.value)}
                      disabled={readOnly}
                      error={Boolean(validationErrors.motor)}
                      helperText={validationErrors.motor}
                    />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <TextField
                      label="Power"
                      fullWidth
                      required
                      value={form.power}
                      onChange={(e) => setField('power', e.target.value)}
                      disabled={readOnly}
                      error={Boolean(validationErrors.power)}
                      helperText={validationErrors.power}
                    />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <TextField
                      label="Max Pressure"
                      fullWidth
                      required
                      value={form.maxPressure}
                      onChange={(e) => setField('maxPressure', e.target.value)}
                      disabled={readOnly}
                      error={Boolean(validationErrors.maxPressure)}
                      helperText={validationErrors.maxPressure}
                    />
                  </Grid>
                </>
              ) : (
                <>
                  <Grid item xs={12} md={6}>
                    <TextField
                      label="Brand"
                      fullWidth
                      required
                      value={form.brand}
                      onChange={(e) => setField('brand', e.target.value)}
                      disabled={readOnly}
                      error={Boolean(validationErrors.brand)}
                      helperText={validationErrors.brand}
                    />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <TextField
                      label="Serial Number"
                      fullWidth
                      required
                      value={form.serialNumber}
                      onChange={(e) => setField('serialNumber', e.target.value)}
                      disabled={readOnly}
                      error={Boolean(validationErrors.serialNumber)}
                      helperText={validationErrors.serialNumber}
                    />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <TextField
                      label="Type"
                      fullWidth
                      required
                      value={form.type}
                      onChange={(e) => setField('type', e.target.value)}
                      disabled={readOnly}
                      error={Boolean(validationErrors.type)}
                      helperText={validationErrors.type}
                    />
                  </Grid>
                  <Grid item xs={12} md={3}>
                    <TextField
                      label="Capacity"
                      fullWidth
                      required
                      value={form.capacity}
                      onChange={(e) => setField('capacity', e.target.value)}
                      disabled={readOnly}
                      error={Boolean(validationErrors.capacity)}
                      helperText={validationErrors.capacity}
                    />
                  </Grid>
                  <Grid item xs={12} md={3}>
                    <TextField
                      label="Power Supply"
                      fullWidth
                      required
                      value={form.powerSupply || ''}
                      onChange={(e) => setField('powerSupply', e.target.value)}
                      disabled={readOnly}
                      error={Boolean(validationErrors.powerSupply)}
                      helperText={validationErrors.powerSupply}
                    />
                  </Grid>
                  {category === 'air-condition' ? (
                    <Grid item xs={12} md={6}>
                      <TextField
                        label="Refrigerant"
                        fullWidth
                        required
                        value={form.refrigerant}
                        onChange={(e) => setField('refrigerant', e.target.value)}
                        disabled={readOnly}
                        error={Boolean(validationErrors.refrigerant)}
                        helperText={validationErrors.refrigerant}
                      />
                    </Grid>
                  ) : null}
                  {category === 'pump' ? (
                    <Grid item xs={12} md={3}>
                      <TextField
                        label="RPM"
                        fullWidth
                        required
                        value={form.rpm}
                        onChange={(e) => setField('rpm', e.target.value)}
                        disabled={readOnly}
                        error={Boolean(validationErrors.rpm)}
                        helperText={validationErrors.rpm}
                      />
                    </Grid>
                  ) : null}
                  {category === 'exhaust-fan' ? (
                    <>
                      <Grid item xs={12} md={3}>
                        <TextField
                          label="RPM"
                          fullWidth
                          required
                          value={form.rpm}
                          onChange={(e) => setField('rpm', e.target.value)}
                          disabled={readOnly}
                          error={Boolean(validationErrors.rpm)}
                          helperText={validationErrors.rpm}
                        />
                      </Grid>
                      <Grid item xs={12} md={6}>
                        <TextField
                          label="Air Delivery"
                          fullWidth
                          required
                          value={form.airDelivery}
                          onChange={(e) => setField('airDelivery', e.target.value)}
                          disabled={readOnly}
                          error={Boolean(validationErrors.airDelivery)}
                          helperText={validationErrors.airDelivery}
                        />
                      </Grid>
                    </>
                  ) : null}
                  {category === 'compressor' ? (
                    <>
                      <Grid item xs={12} md={3}>
                        <TextField
                          label="CFM"
                          fullWidth
                          required
                          value={form.cfm}
                          onChange={(e) => setField('cfm', e.target.value)}
                          disabled={readOnly}
                          error={Boolean(validationErrors.cfm)}
                          helperText={validationErrors.cfm}
                        />
                      </Grid>
                      <Grid item xs={12} md={3}>
                        <TextField
                          label="PSI"
                          fullWidth
                          required
                          value={form.psi}
                          onChange={(e) => setField('psi', e.target.value)}
                          disabled={readOnly}
                          error={Boolean(validationErrors.psi)}
                          helperText={validationErrors.psi}
                        />
                      </Grid>
                      <Grid item xs={12} md={6}>
                        <TextField
                          label="Tank Size"
                          fullWidth
                          required
                          value={form.tankSize}
                          onChange={(e) => setField('tankSize', e.target.value)}
                          disabled={readOnly}
                          error={Boolean(validationErrors.tankSize)}
                          helperText={validationErrors.tankSize}
                        />
                      </Grid>
                    </>
                  ) : null}
                </>
              )}

              <Grid item xs={12} md={4}>
                <TextField
                  label="Date Installed"
                  type="date"
                  InputLabelProps={{ shrink: true }}
                  fullWidth
                  value={form.dateInstalled}
                  onChange={(e) => setField('dateInstalled', e.target.value)}
                  disabled={readOnly}
                  required
                  error={Boolean(validationErrors.dateInstalled)}
                  helperText={validationErrors.dateInstalled}
                />
              </Grid>

              <Grid item xs={12} md={8}>
                <FormControl fullWidth error={Boolean(validationErrors.location)}>
                  <InputLabel>Location</InputLabel>
                  <Select
                    label="Location"
                    value={form.location}
                    onChange={(e) => setField('location', e.target.value)}
                    disabled={readOnly}
                    required
                  >
                    {locations.map((l) => (
                      <MenuItem key={l._id} value={l._id}>
                        {l.name}
                      </MenuItem>
                    ))}
                  </Select>
                  {validationErrors.location ? (
                    <FormHelperText>{validationErrors.location}</FormHelperText>
                  ) : null}
                </FormControl>
              </Grid>

              <Grid item xs={12} md={6}>
                <TextField
                  label="Date Last PMS Performed"
                  type="date"
                  InputLabelProps={{ shrink: true }}
                  fullWidth
                  value={form.lastPmsDate}
                  onChange={(e) => setField('lastPmsDate', e.target.value)}
                  required
                  error={Boolean(validationErrors.lastPmsDate)}
                  helperText={validationErrors.lastPmsDate}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  label="Date Next PMS Will Be On"
                  type="date"
                  InputLabelProps={{ shrink: true }}
                  fullWidth
                  value={form.nextPmsDate}
                  onChange={(e) => setField('nextPmsDate', e.target.value)}
                  required={form.status !== 'inactive'}
                  disabled={form.status === 'inactive'}
                  error={Boolean(validationErrors.nextPmsDate)}
                  helperText={form.status === 'inactive' ? 'Set the status to Active to assign the next PMS date.' : validationErrors.nextPmsDate}
                />
              </Grid>

              <Grid item xs={12} md={8}>
                <TextField
                  label="Remarks"
                  fullWidth
                  multiline
                  minRows={3}
                  value={form.remarks}
                  onChange={(e) => setField('remarks', e.target.value)}
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <FormControl fullWidth error={Boolean(validationErrors.status)}>
                  <InputLabel>Status</InputLabel>
                  <Select
                    label="Status"
                    value={form.status}
                    onChange={(e) => setField('status', e.target.value)}
                    disabled={readOnly}
                    required
                  >
                    <MenuItem value="active">Active</MenuItem>
                    <MenuItem value="inactive">Inactive</MenuItem>
                  </Select>
                  {validationErrors.status ? <FormHelperText>{validationErrors.status}</FormHelperText> : null}
                </FormControl>
              </Grid>
            </Grid>
          </Box>

          {lastEditedLabel ? (
            <Box sx={{ display: 'flex', justifyContent: 'flex-end', color: 'error.main', fontSize: 13, fontWeight: 600 }}>{lastEditedLabel}</Box>
          ) : null}

          {isEdit ? <RepairHistory category={category} equipmentId={initialValue._id} /> : null}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button variant="contained" onClick={onSubmit} disabled={saving}>
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
}
