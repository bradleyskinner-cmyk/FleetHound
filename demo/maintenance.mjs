// Fictional browser demo only. These roles are not an authorization boundary.
const steps = {
  repair: {role: 'maintenance', prior: 'open', next: 'repaired'},
  release: {role: 'manager', prior: 'repaired', next: 'closed'},
};

export function maintenanceIssues(records, events) {
  const byInspection = new Map();
  for (const event of events) {
    const list = byInspection.get(event.inspectionId) ?? [];
    list.push(event);
    byInspection.set(event.inspectionId, list);
  }
  return records.filter(record => record.result === 'fail').map(inspection => {
    const history = byInspection.get(inspection.id) ?? [];
    return {inspection, history, status: history.length ? steps[history.at(-1).kind].next : 'open'};
  });
}

export function addMaintenanceEvent(records, events, {inspectionId, kind, role, actor, note}, date) {
  const issue = maintenanceIssues(records, events).find(item => item.inspection.id === inspectionId);
  if (!issue) throw new Error('That maintenance issue is unavailable.');
  if (!Object.hasOwn(steps, kind) || steps[kind].role !== role) throw new Error('Switch to the demo role for this action.');
  if (issue.status !== steps[kind].prior) throw new Error('This issue has already changed. Review its current status.');
  actor = actor.trim();
  note = note.trim();
  if (!actor || !note) throw new Error('Enter a name and a note.');
  if (actor.length > 80 || note.length > 500) throw new Error('Keep the name within 80 characters and the note within 500.');
  return [...events, {inspectionId, kind, actor, note, date}];
}

export function filterMaintenance(issues, query) {
  const term = query.trim().toLowerCase();
  return issues.filter(({inspection, history, status}) => [
    inspection.id, status, ...inspection.checks.filter(check => check.result === 'fail').map(check => check.label),
    ...history.flatMap(event => [event.actor, event.note, event.kind === 'repair' ? 'repair logged' : 'return to service'])
  ].some(value => value.toLowerCase().includes(term)));
}
