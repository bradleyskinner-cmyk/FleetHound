export const ASSETS = Object.freeze([
  { id: 'SL-014', name: 'Scissor lift', location: 'Demo Yard A', templateVersion: 'scissor-lift-sample-v2', checks: [
    { id: 'controls', label: 'Controls check (sample)' },
    { id: 'tires', label: 'Wheels check (sample)' },
    { id: 'platform', label: 'Platform and entry gate (sample)' },
    { id: 'visible-damage', label: 'Visible damage or leaks (sample)' },
    { id: 'warnings', label: 'Warning labels (sample)' },
    { id: 'battery', label: 'Battery area (sample)' },
  ] },
  { id: 'EX-003', name: 'Excavator', location: 'Demo Yard B', templateVersion: 'excavator-sample-v1', checks: [
    { id: 'controls', label: 'Controls check (sample)' },
    { id: 'tracks', label: 'Tracks check (sample)' },
  ] },
]);
export const findAsset = id => ASSETS.find(asset => asset.id === id);
export function makeInspection({ assetId, answers, notes = '' }, { id, now }) {
  const asset = findAsset(assetId);
  if (!asset) throw new Error('Select an equipment ID from the list.');
  if (!asset.checks.every(check => ['pass', 'fail'].includes(answers[check.id]))) {
    throw new Error('Answer every checklist item.');
  }
  const checks = asset.checks.map(check => ({...check, result: answers[check.id]}));
  const result = checks.some(check => check.result === 'fail') ? 'fail' : 'pass';
  const cleanNotes = notes.trim();
  if (result === 'fail' && !cleanNotes) throw new Error('Add a note explaining the failure.');
  if (cleanNotes.length > 500) throw new Error('Keep the note under 500 characters.');
  return { id, assetId, assetName: asset.name, location: asset.location, templateVersion: asset.templateVersion, date: now, checks, result, notes: cleanNotes };
}
export function filterHistory(records, query) {
  const term = query.trim().toLowerCase();
  return records.filter(record => [record.assetId, record.assetName, record.location, record.result, record.notes]
    .some(value => value.toLowerCase().includes(term)));
}
export function flaggedAssets(records) {
  return [...new Set(records.filter(record => record.result === 'fail').map(record => record.assetId))];
}
