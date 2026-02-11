export const CATEGORIES = [
  { key: 'air-condition', label: 'Air Condition' },
  { key: 'pump', label: 'Pump' },
  { key: 'exhaust-fan', label: 'Exhaust Fan' },
  { key: 'compressor', label: 'Compressor' },
  { key: 'generator', label: 'Generator' },
  { key: 'melamine', label: 'Melamine' },
];

export function categoryLabel(key) {
  return CATEGORIES.find((c) => c.key === key)?.label || key;
}
