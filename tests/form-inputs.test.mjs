import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {dateParts,shiftDate,shiftMonth,monthCells,position}=createRequire(import.meta.url)('../src/scripts/form-inputs.js');

test('calendar dates reject invalid days and handle Gregorian leap years including years below 100',()=>{
 for(const value of ['2024-02-29','2000-02-29','0001-01-01','0099-12-31'])assert.ok(dateParts(value),value);
 for(const value of ['2026-02-29','1900-02-29','2026-04-31','2026-13-01','2026-00-01','0000-01-01','2026-1-1','2026-12-14T00:00:00Z',''])assert.equal(dateParts(value),null,value);
});
test('calendar navigation clamps month-end days and moves across years without local timezone arithmetic',()=>{
 assert.equal(shiftMonth('2024-01-31',1),'2024-02-29');assert.equal(shiftMonth('2026-01-31',1),'2026-02-28');
 assert.equal(shiftMonth('2024-02-29',12),'2025-02-28');assert.equal(shiftMonth('2026-12-31',1),'2027-01-31');
 assert.equal(shiftMonth('0001-01-01',-12),'0001-01-01');assert.equal(shiftDate('2024-02-28',1),'2024-02-29');assert.equal(shiftDate('2026-12-31',1),'2027-01-01');
});
test('calendar grid has six Sunday-first weeks with adjacent month days and one copy of every date',()=>{
 const cells=monthCells('2026-12-14');assert.equal(cells.length,42);assert.equal(cells[0].iso,'2026-11-29');assert.equal(cells.at(-1).iso,'2027-01-09');
 assert.equal(new Set(cells.map(row=>row.iso)).size,42);assert.equal(cells.filter(row=>!row.outside).length,31);
 assert.equal(monthCells('2024-02-14').filter(row=>!row.outside).length,29);
});
test('VOD positions preserve hundredths, zero start and four-digit hours using the existing API format',()=>{
 assert.deepEqual(position(['0','10','0','0']),{text:'0:10:00.00',ticks:60000});
 assert.deepEqual(position([0,29,56,45]),{text:'0:29:56.45',ticks:179645});
 assert.deepEqual(position([0,0,0,1]),{text:'0:00:00.01',ticks:1});
 assert.deepEqual(position([0,0,0,0]),{text:'0:00:00.00',ticks:0});assert.equal(position([9999,59,59,99]).text,'9999:59:59.99');
});
test('invalid or incomplete VOD parts cannot silently become valid timestamps',()=>{
 for(const parts of [[0,60,0,0],[0,0,60,0],[0,0,0,100],[-1,0,0,0],[10000,0,0,0],[0,0,1.5,0],['',0,0,0],[0,0,null,0],[0,0,0],null])assert.equal(position(parts),null,JSON.stringify(parts));
});
