import { test } from 'node:test';
import assert from 'node:assert/strict';
import { maintenanceIssues, addMaintenanceEvent, filterMaintenance } from '../demo/maintenance.mjs';

const failed = {id:'failed-1', assetId:'SL-014', result:'fail', notes:'Original note', checks:[{label:'Wheels',result:'fail'}]};
const pass = {...failed,id:'passing',result:'pass'};
const na = {...failed,id:'na',result:'na'};
const second = {...failed,id:'failed-2'};
const date = '2026-12-04T00:00:00Z';
const repair = {inspectionId:failed.id,kind:'repair',role:'maintenance',actor:'  Pat  ',note:'  Sample repair  '};
const release = {...repair,kind:'release',role:'manager',actor:'Taylor',note:'Sample release'};

test('only failures open issues; later passes and N/A leave them open', () => {
  const issues = maintenanceIssues([na,pass,failed], []);
  assert.equal(issues.length,1);
  assert.equal(issues[0].inspection,failed);
  assert.equal(issues[0].status,'open');
});

test('repair and release are separate, append-only demo actions', () => {
  const records = [failed];
  const snapshot = structuredClone(records);
  assert.throws(() => addMaintenanceEvent(records, [], release, date), /already changed/);
  for (const role of ['operator','manager']) {
    assert.throws(() => addMaintenanceEvent(records, [], {...repair,role}, date), /demo role/);
  }
  for (const input of [{...repair,note:'  '},{...repair,actor:'  '}]) {
    assert.throws(() => addMaintenanceEvent(records, [], input, date), /name and a note/);
  }
  const repaired = addMaintenanceEvent(records, [], repair, date);
  assert.deepEqual(repaired,[{inspectionId:failed.id,kind:'repair',actor:'Pat',note:'Sample repair',date}]);
  assert.equal(maintenanceIssues(records,repaired)[0].status,'repaired');
  assert.throws(() => addMaintenanceEvent(records, repaired, {...release,role:'maintenance'}, date), /demo role/);
  assert.throws(() => addMaintenanceEvent(records, repaired, repair, date), /already changed/);
  const closed = addMaintenanceEvent(records, repaired, release, date);
  assert.equal(repaired.length,1);
  assert.equal(closed.length,2);
  assert.throws(() => addMaintenanceEvent(records, closed, release, date), /already changed/);
  assert.deepEqual(records,snapshot);
  const issues = maintenanceIssues([failed,second],closed);
  assert.deepEqual(issues.map(issue => issue.status), ['closed','open']);
  for (const query of ['sample repair','SAMPLE RELEASE','taylor','return to service']) {
    assert.deepEqual(filterMaintenance(issues,query),[issues[0]]);
  }
});
