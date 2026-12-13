import { createHash } from 'node:crypto';

// Read the publisher's JSON assignment without executing JavaScript at build time.
export function recordSnapshot(data, manifest) {
  const source=data.replace(/^(?:\s*\/\/[^\n]*\n)*/, '').trim();
  if(!/^globalThis\.NOWLOADING_RECORDS\s*=/.test(source))throw new Error('공개 기록 형식을 확인해 주세요.');
  const records=JSON.parse(source.replace(/^globalThis\.NOWLOADING_RECORDS\s*=\s*/, '').replace(/;\s*$/, ''));
  const state=JSON.parse(manifest);
  if(state.version!==1||state.recordSchema!==4||!Number.isSafeInteger(state.revision)||state.revision<0||!Array.isArray(records)||!Array.isArray(state.recordIds))throw new Error('공개 기록 버전을 확인해 주세요.');
  const ids=records.map(row=>row.id);
  if(new Set(ids).size!==ids.length||ids.some(id=>!Number.isSafeInteger(id)||id<=0)||state.recordIds.length!==ids.length||new Set(state.recordIds).size!==ids.length||state.recordIds.some(id=>!ids.includes(id)))throw new Error('기록과 배포 확인 파일의 목록이 일치하지 않습니다.');
  const content=JSON.stringify({version:1,recordSchema:4,revision:state.revision,records})+'\n';
  const hash=createHash('sha256').update(content).digest('hex');
  const version={version:1,recordSchema:4,revision:state.revision,hash,path:`record-snapshots/${hash}.json`};
  return {version,content};
}
