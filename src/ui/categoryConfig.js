import { categoryLabel } from '../lib/categories.js';

function formatDateCell(raw) {
  if (!raw) return '';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString();
}

function locationName(params) {
  const loc = params.row?.location;
  if (!loc) return '';
  return typeof loc === 'string' ? loc : loc.name;
}

export function normalizeRowId(row) {
  if (!row) return row;
  return { ...row, id: row._id || row.id };
}

function dateValueGetter(params) {
  const value = params.row?.[params.field];
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function commonColumns() {
  return [
    { field: 'brand', headerName: 'Brand', flex: 1, minWidth: 140 },
    { field: 'serialNumber', headerName: 'Serial No.', flex: 1, minWidth: 140 },
    { field: 'type', headerName: 'Type', flex: 1, minWidth: 120 },
    { field: 'capacity', headerName: 'Capacity', flex: 1, minWidth: 120 },
    { field: 'powerSupply', headerName: 'Power Supply', flex: 1, minWidth: 140 },
    {
      field: 'location',
      headerName: 'Location',
      flex: 1,
      minWidth: 160,
      renderCell: locationName,
    },
    {
      field: 'lastPmsDate',
      headerName: 'Last PMS',
      minWidth: 140,
      renderCell: (params) => formatDateCell(params.row?.lastPmsDate),
    },
    {
      field: 'nextPmsDate',
      headerName: 'Next PMS',
      minWidth: 140,
      renderCell: (params) => formatDateCell(params.row?.nextPmsDate),
    },
    { field: 'status', headerName: 'Status', minWidth: 110 },
  ];
}

export function getColumnsForCategory(category) {
  if (category === 'generator') {
    return [
      { field: 'brandGenerator', headerName: 'Brand (Generator)', flex: 1, minWidth: 160 },
      { field: 'brandEngine', headerName: 'Brand (Engine)', flex: 1, minWidth: 160 },
      { field: 'serialNumber', headerName: 'Serial No.', flex: 1, minWidth: 140 },
      { field: 'type', headerName: 'Type', flex: 1, minWidth: 120 },
      { field: 'capacity', headerName: 'Capacity', flex: 1, minWidth: 120 },
      { field: 'fuelType', headerName: 'Fuel Type', flex: 1, minWidth: 120 },
      { field: 'powerOutputKw', headerName: 'Power Output (kW)', flex: 1, minWidth: 170 },
      { field: 'rpm', headerName: 'RPM', flex: 1, minWidth: 90 },
      {
        field: 'location',
        headerName: 'Location',
        flex: 1,
        minWidth: 160,
        valueGetter: (params) => locationName(params),
        renderCell: locationName,
      },
      {
        field: 'lastPmsDate',
        headerName: 'Last PMS',
        type: 'date',
        minWidth: 140,
        valueGetter: dateValueGetter,
        renderCell: (params) => formatDateCell(params.row?.lastPmsDate),
      },
      {
        field: 'nextPmsDate',
        headerName: 'Next PMS',
        type: 'date',
        minWidth: 140,
        valueGetter: dateValueGetter,
        renderCell: (params) => formatDateCell(params.row?.nextPmsDate),
      },
      { field: 'status', headerName: 'Status', minWidth: 110 },
    ];
  }

  if (category === 'melamine') {
    return [
      { field: 'brand', headerName: 'Brand', flex: 1, minWidth: 140 },
      { field: 'serialNumber', headerName: 'Serial No.', flex: 1, minWidth: 140 },
      { field: 'type', headerName: 'Type', flex: 1, minWidth: 120 },
      { field: 'registrationNumber', headerName: 'Reg. No.', flex: 1, minWidth: 140 },
      { field: 'powerSupply', headerName: 'Power Supply', flex: 1, minWidth: 140 },
      { field: 'cylinderDiameter', headerName: 'Cylinder Dia.', flex: 1, minWidth: 140 },
      { field: 'plateSize', headerName: 'Plate Size', flex: 1, minWidth: 130 },
      { field: 'motor', headerName: 'Motor', flex: 1, minWidth: 130 },
      { field: 'power', headerName: 'Power', flex: 1, minWidth: 120 },
      { field: 'maxPressure', headerName: 'Max Pressure', flex: 1, minWidth: 140 },
      {
        field: 'location',
        headerName: 'Location',
        flex: 1,
        minWidth: 160,
        renderCell: locationName,
      },
      {
        field: 'lastPmsDate',
        headerName: 'Last PMS',
        minWidth: 140,
        renderCell: (params) => formatDateCell(params.row?.lastPmsDate),
      },
      {
        field: 'nextPmsDate',
        headerName: 'Next PMS',
        minWidth: 140,
        renderCell: (params) => formatDateCell(params.row?.nextPmsDate),
      },
      { field: 'status', headerName: 'Status', minWidth: 110 },
    ];
  }

  if (category === 'exhaust-fan') {
    const cols = commonColumns();
    cols.splice(5, 0, { field: 'rpm', headerName: 'RPM', flex: 1, minWidth: 90 });
    cols.splice(6, 0, { field: 'airDelivery', headerName: 'Air Delivery', flex: 1, minWidth: 130 });
    return cols;
  }

  if (category === 'pump') {
    const cols = commonColumns();
    cols.splice(5, 0, { field: 'rpm', headerName: 'RPM', flex: 1, minWidth: 90 });
    return cols;
  }

  if (category === 'compressor') {
    const cols = commonColumns();
    cols.splice(5, 0, { field: 'cfm', headerName: 'CFM', flex: 1, minWidth: 90 });
    cols.splice(6, 0, { field: 'psi', headerName: 'PSI', flex: 1, minWidth: 90 });
    cols.splice(7, 0, { field: 'tankSize', headerName: 'Tank Size', flex: 1, minWidth: 120 });
    return cols;
  }

  if (category === 'air-condition') {
    const cols = commonColumns();
    cols.splice(5, 0, { field: 'refrigerant', headerName: 'Refrigerant', flex: 1, minWidth: 120 });
    return cols;
  }

  return commonColumns().map((c) => ({ ...c, headerName: c.headerName || categoryLabel(category) }));
}
