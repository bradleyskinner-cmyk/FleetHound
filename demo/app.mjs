import { ASSETS, findAsset, makeInspection, filterHistory, flaggedAssets } from './inspection.mjs';
import { inspectionLink } from './links.mjs';
const KEY = 'fleethound:fictional-inspection-demo:v1';
const byId = id => document.getElementById(id);
const equipment = byId('equipment'), form = byId('inspection'), result = byId('result');
const query = new URLSearchParams(location.search).get('equipment');
const timestamp = new Intl.DateTimeFormat(undefined, {dateStyle:'short',timeStyle:'short'});
let records = [];
let savedDataAvailable = true;
function readRecords() {
  const saved = JSON.parse(localStorage.getItem(KEY) ?? '[]');
  if (!Array.isArray(saved) || saved.some(record => !record || typeof record !== 'object'
    || ['assetId','assetName','location','result','notes','date'].some(field => typeof record[field] !== 'string')
    || !['pass','fail','na'].includes(record.result) || !Number.isFinite(Date.parse(record.date))
    || !Array.isArray(record.checks) || record.checks.some(check => !check || typeof check.label !== 'string'
      || !['pass','fail','na'].includes(check.result) || (check.comment !== undefined && typeof check.comment !== 'string')))) throw new Error('Invalid browser data');
  return saved;
}
function refreshStorage() {
  try { records = readRecords(); savedDataAvailable = true; }
  catch { records = []; savedDataAvailable = false; }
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
  const flagged = flaggedAssets(records);
  byId('flagged').replaceChildren(...(flagged.length ? flagged.map(id => textNode('li',id + ' · Review required')) : [textNode('li','None')]));
  const matched = filterHistory(records, byId('search').value);
  byId('history-status').textContent = !savedDataAvailable ? 'Browser records are unavailable.' : matched.length ? '' : 'No matching inspections.';
  byId('history').replaceChildren(...matched.map(record => {
    const row = textNode('li','', 'record');
    row.append(textNode('strong',record.assetId + ' · ' + record.assetName + ' · ' + (record.result === 'na' ? 'N/A only' : record.result.toUpperCase()),record.result === 'fail' ? 'warning' : record.result === 'pass' ? 'pass' : 'muted'),
      document.createTextNode(' · ' + record.location + ' · ' + timestamp.format(new Date(record.date))));
    const failed = record.checks.filter(check => check.result === 'fail');
    for (const check of failed) row.append(textNode('div','Failed: ' + check.label + (check.comment ? ' · ' + check.comment : '')));
    if (record.notes) row.append(textNode('div',record.notes));
    return row;
  }));
}
if (query !== null) {
  if (findAsset(query)) equipment.value = query;
  else byId('link-error').hidden = false;
}
equipment.addEventListener('change', () => { byId('link-error').hidden = true; result.textContent = ''; renderChecklist(); });
byId('search').addEventListener('input', renderHistory);
window.addEventListener('storage', event => { if (event.key === KEY || event.key === null) { refreshStorage(); renderHistory(); } });
form.addEventListener('submit', event => {
  event.preventDefault();
  try {
    const data = new FormData(form);
    const itemComments = Object.fromEntries([...data].filter(([k]) => k.startsWith('comment-')).map(([k,v]) => [k.slice(8),v]));
    const record = makeInspection({assetId: equipment.value, answers: Object.fromEntries(data), itemComments, notes: byId('notes').value}, {
      id: globalThis.crypto.randomUUID?.() ?? ('demo-' + Date.now() + '-' + Math.random().toString(36).slice(2)), now: new Date().toISOString()
    });
    const next = [record, ...readRecords()];
    localStorage.setItem(KEY, JSON.stringify(next));
    records = next; savedDataAvailable = true;
    const selected = equipment.value;
    form.reset(); equipment.value = selected; renderChecklist(); renderHistory();
    result.textContent = record.result === 'fail'
      ? 'Demo failure saved. The asset is flagged for manager review.'
      : record.result === 'pass' ? 'Demo inspection passed and was saved.'
      : 'Demo inspection saved as N/A only. No maintenance flag created.';
    result.className = record.result === 'fail' ? 'warning' : record.result === 'pass' ? 'pass' : 'muted';
  } catch (error) {
    result.textContent = 'Not saved. ' + (error instanceof Error ? error.message : 'Browser storage unavailable.');
    result.className = 'warning';
  }
});
refreshStorage(); renderChecklist(); renderHistory();
