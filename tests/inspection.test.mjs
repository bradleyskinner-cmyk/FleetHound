import test from 'node:test';
import assert from 'node:assert/strict';
import { ASSETS, findAsset, makeInspection, filterHistory, flaggedAssets } from '../demo/inspection.mjs';
import { inspectionLink } from '../demo/links.mjs';
const context = {id:'demo-id',now:'2026-12-03T12:00:00.000Z'};
const passing = {assetId:'SL-014',answers:Object.fromEntries(findAsset('SL-014').checks.map(check => [check.id, 'pass']))};
const failed = {...passing,answers:{...passing.answers,tires:'fail'},itemComments:{tires:'  Sample damage  '},notes:' Extra detail '};
test('asset IDs are unique and exact', () => {
 assert.equal(new Set(ASSETS.map(a=>a.id)).size, ASSETS.length);
 assert.equal(findAsset('sl-014'), undefined);
 assert.throws(()=>makeInspection({...passing,assetId:'invalid'},context),/Select/);
});
test('pass and fail are derived; submitted checks are captured', () => {
 assert.equal(makeInspection(passing,context).result,'pass');
 const record=makeInspection(failed,context);
 assert.equal(record.result,'fail'); assert.equal(record.checks[1].result,'fail');
 assert.equal(record.notes,'Extra detail');
 assert.equal(record.checks[1].comment,'Sample damage');
 assert.equal(record.templateVersion,'scissor-lift-sample-v2');
 assert.equal(record.checks.length,6);
});
test('reject incomplete checks, invalid answers and a failure without a meaningful note', () => {
 assert.throws(()=>makeInspection({...passing,answers:{controls:'pass'}},context),/Answer every/);
 assert.throws(()=>makeInspection({...passing,answers:{controls:'pass',tires:'maybe'}},context),/Answer every/);
 assert.throws(()=>makeInspection({...failed,itemComments:{tires:'   '}},context),/Add a failure comment/);
 assert.throws(()=>makeInspection({...failed,notes:'x'.repeat(501)},context),/500/);
});
test('equipment has its own checklist', () => {
 assert.throws(()=>makeInspection({...passing,assetId:'EX-003'},context),/Answer every/);
});
test('filters are case insensitive, and a passing record does not clear a prior failure', () => {
 const results=[makeInspection(passing,context),makeInspection(failed,context)];
 assert.equal(filterHistory(results,'  DAMAGE ').length,1);
 assert.equal(filterHistory(results,'demo yard A').length,2);
 assert.deepEqual(flaggedAssets(results),['SL-014']);
});

test('equipment link stays under the demo path and drops unrelated parameters', () => {
 assert.equal(inspectionLink('https://example.test/FleetHound/demo/labels.html?stale=value', 'SL-014').href,
  'https://example.test/FleetHound/demo/?equipment=SL-014#operator');
 assert.equal(inspectionLink('https://example.test/FleetHound/demo/#manager', 'EX-003').href,
  'https://example.test/FleetHound/demo/?equipment=EX-003#operator');
 assert.throws(()=>inspectionLink('https://example.test/FleetHound/demo/', 'UNKNOWN'),/Unknown/);
 assert.throws(()=>inspectionLink('file:///tmp/demo/labels.html', 'SL-014'),/web server/);
});

test('each failed item needs its own comment, independent of general notes', () => {
 const two = {...failed,answers:{...failed.answers,controls:'fail'},notes:'General note'};
 assert.throws(()=>makeInspection(two,context),/Controls check/);
 assert.throws(()=>makeInspection({...two,itemComments:{controls:'Good note',tires:'x'.repeat(501)}},context),/500/);
 const record=makeInspection({...two,itemComments:{controls:'First',tires:'Second'}},context);
 assert.deepEqual(record.checks.slice(0,2).map(c=>c.comment),['First','Second']);
 assert.equal(filterHistory([record],'Second').length,1);
});
test('N/A is a selection, ignores stale row comments, and creates no maintenance flag', () => {
 const mixed=makeInspection({...passing,answers:{...passing.answers,tires:'na'},itemComments:{tires:'Not applicable'}},context);
 assert.equal(mixed.result,'pass'); assert.equal(mixed.checks[1].comment,'');
 const all=makeInspection({...passing,answers:Object.fromEntries(findAsset('SL-014').checks.map(c=>[c.id,'na']))},context);
 assert.equal(all.result,'na'); assert.deepEqual(flaggedAssets([mixed,all]),[]);
 assert.equal(filterHistory([all],'N/A').length,1);
 const realFailure=makeInspection({...failed,answers:{...failed.answers,controls:'na'}},context);
 assert.equal(realFailure.result,'fail'); assert.deepEqual(flaggedAssets([mixed,all,realFailure]),['SL-014']);
});
