import { ASSETS, findAsset, makeInspection, filterHistory } from './inspection.mjs';
import { maintenanceIssues, addMaintenanceEvent, filterMaintenance } from './maintenance.mjs';
import { inspectionLink } from './links.mjs';
const KEY = 'fleethound:fictional-inspection-demo:v1';
const byId = id => document.getElementById(id);
const equipment = byId('equipment'), form = byId('inspection'), result = byId('result');
const query = new URLSearchParams(location.search).get('equipment');
const timestamp = new Intl.DateTimeFormat(undefined, {dateStyle:'short',timeStyle:'short'});
let records = [], events = [];
let savedDataAvailable = true;
function readStore() {
  const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]');
  const {records: saved, events: log} = Array.isArray(raw) ? {records: raw, events: []} : raw ?? {};
  if (!Array.isArray(saved) || saved.some(record => !record || typeof record !== 'object'
    || ['id','assetId','assetName','location','result','notes','date'].some(field => typeof record[field] !== 'string')
    || !['pass','fail','na'].includes(record.result) || !Number.isFinite(Date.parse(record.date))
    || !Array.isArray(record.checks) || record.checks.some(check => !check || typeof check.label !== 'string'
      || !['pass','fail','na'].includes(check.result) || (check.comment !== undefined && typeof check.comment !== 'string')))) throw new Error('Invalid browser data');
  if (!Array.isArray(log) || log.some(event => !event ||
    ['inspectionId','actor','note','date'].some(field => typeof event[field] !== 'string') ||
    !['repair','release'].includes(event.kind) || !Number.isFinite(Date.parse(event.date)))) throw new Error('Invalid maintenance data');
  return {records: saved, events: log};
}
function refreshStorage() {
  try { ({records, events} = readStore()); savedDataAvailable = true; }
  catch { records = []; events = []; savedDataAvailable = false; }
}
function textNode(tag, value, css) {
  const el = document.createElement(tag);
  el.textContent = value;
  if (css) el.className = css;
  return el;
}
const blank = document.createElement('option');
blank.value = ''; blank.textContent = 'Select equipment'; equipment.append(blank);
for (const asset of ASSETS) {
  const option = document.createElement('option');
  option.value = asset.id; option.textContent = asset.id + ' · ' + asset.name + ' · ' + asset.location;
  equipment.append(option);
}
function renderChecklist() {
  const area = byId('checklist'), link = byId('asset-link'), asset = findAsset(equipment.value);
  area.replaceChildren(); link.hidden = !asset;
  if (!asset) return;
  link.href = inspectionLink(location.href, asset.id).href;
  for (const check of asset.checks) {
    const group = document.createElement('fieldset');
    group.append(textNode('legend', check.label));
    for (const [value, label] of [['pass','Pass'],['fail','Fail'],['na','N/A']]) {
      const input = document.createElement('input');
      input.type = 'radio'; input.name = check.id; input.value = value; input.required = true;
      const choice = document.createElement('label');
      choice.append(input, document.createTextNode(label)); group.append(choice);
    }
    const commentLabel = textNode('label', 'Failure comment: ' + check.label, 'item-comment');
    const comment = document.createElement('textarea');
    comment.name = 'comment-' + check.id; comment.rows = 2; comment.maxLength = 500;
    commentLabel.append(comment); group.append(commentLabel);
    function syncComment() {
      const failed = group.querySelector('input:checked')?.value === 'fail';
      commentLabel.hidden = !failed; comment.disabled = !failed; comment.required = failed;
    }
    group.addEventListener('change', syncComment);
    syncComment(); area.append(group);
  }
}
function renderHistory() {
  const failures = records.filter(record => record.result === 'fail').length;
  byId('failure-count').textContent = failures + (failures === 1 ? ' failed inspection' : ' failed inspections');
  const issues = maintenanceIssues(records, events);
  const flagged = [...new Set(issues.filter(issue => issue.status !== 'closed').map(issue => issue.inspection.assetId))];
  byId('flagged').replaceChildren(...(flagged.length ? flagged.map(id => textNode('li',id + ' · Review required')) : [textNode('li','None')]));
  const term = byId('search').value;
  const inspectionMatches = new Set(filterHistory(records, term).map(record => record.id));
  const maintenanceMatches = new Set(filterMaintenance(issues, term).map(issue => issue.inspection.id));
  const matched = records.filter(record => inspectionMatches.has(record.id) || maintenanceMatches.has(record.id));
  const matches = new Set(matched.map(record => record.id));
  renderMaintenance(issues.filter(issue => matches.has(issue.inspection.id)));
  byId('history-status').textContent = !savedDataAvailable ? 'Browser records are unavailable.' : matched.length ? '' : 'No matching inspections.';
  byId('history').replaceChildren(...matched.map(record => {
    const row = textNode('li','', 'record');
    row.id = 'inspection-' + record.id;
    row.append(textNode('strong',record.assetId + ' · ' + record.assetName + ' · ' + (record.result === 'na' ? 'N/A only' : record.result.toUpperCase()),record.result === 'fail' ? 'warning' : record.result === 'pass' ? 'pass' : 'muted'),
      document.createTextNode(' · ' + record.location + ' · ' + timestamp.format(new Date(record.date))));
    const failed = record.checks.filter(check => check.result === 'fail');
    for (const check of failed) row.append(textNode('div','Failed: ' + check.label + (check.comment ? ' · ' + check.comment : '')));
    if (record.notes) row.append(textNode('div',record.notes));
    return row;
  }));
}
function renderMaintenance(issues) {
  const role = byId('demo-role').value;
  byId('maintenance').replaceChildren(...(issues.length ? issues.map(({inspection, history, status}) => {
    const row = textNode('li', '', 'record issue');
    row.append(textNode('strong', inspection.assetId + ' · ' + {
      open: 'Open', repaired: 'Repair logged, awaiting demo release', closed: 'Closed in demo'
    }[status]));
    const source = textNode('a', 'View original failed inspection');
    source.href = '#inspection-' + encodeURIComponent(inspection.id);
    row.append(textNode('div', inspection.location + ' · ' + timestamp.format(new Date(inspection.date))), source);
    for (const check of inspection.checks.filter(check => check.result === 'fail')) {
      row.append(textNode('div', check.label + (check.comment ? ': ' + check.comment : '')));
    }
    for (const event of history) {
      row.append(textNode('div', (event.kind === 'repair' ? 'Repair logged' : 'Demo return to service')
        + ' · ' + event.actor + ' · ' + timestamp.format(new Date(event.date)) + ' · ' + event.note, 'event'));
    }
    const kind = status === 'open' && role === 'maintenance' ? 'repair'
      : status === 'repaired' && role === 'manager' ? 'release' : null;
    if (!kind) return row;
    const action = document.createElement('form');
    const nameLabel = textNode('label', 'Demo staff name');
    const name = document.createElement('input');
    name.required = true; name.maxLength = 80; nameLabel.append(name);
    const noteLabel = textNode('label', kind === 'repair' ? 'Repair note' : 'Demo release note');
    const note = document.createElement('textarea');
    note.required = true; note.maxLength = 500; note.rows = 2; noteLabel.append(note);
    const button = textNode('button', kind === 'repair' ? 'Log repair' : 'Record demo return to service');
    action.append(nameLabel, noteLabel, button); row.append(action);
    action.addEventListener('submit', event => {
      event.preventDefault();
      const feedback = byId('maintenance-result');
      try {
        const current = readStore();
        const next = addMaintenanceEvent(current.records, current.events, {inspectionId: inspection.id,
          kind, role: byId('demo-role').value, actor: name.value, note: note.value}, new Date().toISOString());
        localStorage.setItem(KEY, JSON.stringify({records: current.records, events: next}));
        records = current.records; events = next; savedDataAvailable = true;
        renderHistory();
        feedback.textContent = kind === 'repair' ? 'Repair logged. This issue still needs demo release.' : 'Demo issue closed. The failed inspection stays in history.';
      } catch (error) { feedback.textContent = 'Not saved. ' + error.message; }
    });
    return row;
  }) : [textNode('li', 'No matching maintenance issues.')]));
}
if (query !== null) {
  if (findAsset(query)) equipment.value = query;
  else byId('link-error').hidden = false;
}
equipment.addEventListener('change', () => { byId('link-error').hidden = true; result.textContent = ''; renderChecklist(); });
byId('search').addEventListener('input', renderHistory);
byId('demo-role').addEventListener('change', renderHistory);
window.addEventListener('storage', event => { if (event.key === KEY || event.key === null) { refreshStorage(); renderHistory(); } });
form.addEventListener('submit', event => {
  event.preventDefault();
  try {
    const data = new FormData(form);
    const itemComments = Object.fromEntries([...data].filter(([k]) => k.startsWith('comment-')).map(([k,v]) => [k.slice(8),v]));
    const record = makeInspection({assetId: equipment.value, answers: Object.fromEntries(data), itemComments, notes: byId('notes').value}, {
      id: globalThis.crypto.randomUUID?.() ?? ('demo-' + Date.now() + '-' + Math.random().toString(36).slice(2)), now: new Date().toISOString()
    });
    const current = readStore();
    const next = [record, ...current.records];
    localStorage.setItem(KEY, JSON.stringify({records: next, events: current.events}));
    records = next; events = current.events; savedDataAvailable = true;
    const selected = equipment.value;
    form.reset(); equipment.value = selected; renderChecklist(); renderHistory();
    result.textContent = record.result === 'fail'
      ? 'Demo failure saved. A maintenance issue is open for manager review.'
      : record.result === 'pass' ? 'Demo inspection passed and was saved.'
      : 'Demo inspection saved as N/A only. No maintenance flag created.';
    result.className = record.result === 'fail' ? 'warning' : record.result === 'pass' ? 'pass' : 'muted';
  } catch (error) {
    result.textContent = 'Not saved. ' + (error instanceof Error ? error.message : 'Browser storage unavailable.');
    result.className = 'warning';
  }
});
refreshStorage(); renderChecklist(); renderHistory();
