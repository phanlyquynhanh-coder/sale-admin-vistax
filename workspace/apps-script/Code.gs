/**
 * VistaX Workspace – máy chủ Google Apps Script (dự án riêng, tách khỏi Sale Admin VistaX)
 * - Dữ liệu: Google Sheet "VistaX Workspace – Dữ liệu", mỗi mục 1 dòng (cột A: bộ/mã, cột B: nội dung).
 * - Checklist: chỉ ĐỌC để đối chiếu, không ghi.
 * Triển khai: Web app · Execute as: User accessing the web app · Who has access: Anyone with Google account.
 */
const CHECKLIST_ID = 'DAN_ID_GOOGLE_SHEET_CHECKLIST_VAO_DAY';
const SETS = ['deals', 'tasks', 'notes', 'reports', 'logs', 'config'];
const MAX_LOGS = 1000;

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index').setTitle('VistaX Workspace')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** Chạy một lần (bấm Run) để cấp quyền và tạo file dữ liệu. */
function setup() {
  SpreadsheetApp.openById(CHECKLIST_ID).getName();
  Logger.log('File dữ liệu: ' + ss_(true).getUrl());
}

function ss_(create) {
  const p = PropertiesService.getScriptProperties(), id = p.getProperty('DATA_ID');
  if (id) return SpreadsheetApp.openById(id);
  if (!create) throw new Error('Chưa cài đặt: mở dự án Apps Script và chạy hàm setup một lần.');
  const ss = SpreadsheetApp.create('VistaX Workspace – Dữ liệu'), sh = ss.getSheets()[0].setName('data');
  sh.getRange('A:B').setNumberFormat('@');
  sh.getRange('A1:C1').setValues([['Mã', 'Nội dung', 0]]);
  sh.setFrozenRows(1);
  p.setProperty('DATA_ID', ss.getId());
  return ss;
}

/** Tải toàn bộ. Nếu phiên bản không đổi thì chỉ trả số phiên bản. */
function loadAll(since) {
  const sh = ss_().getSheetByName('data'), version = Number(sh.getRange('C1').getValue()) || 0;
  if (since && Number(since) === version) return { version };
  const n = sh.getLastRow() - 1, docs = {};
  if (n > 0) sh.getRange(2, 1, n, 2).getValues().forEach(r => { if (r[0]) docs[r[0]] = String(r[1]); });
  return { version, docs };
}

/** Ghi thay đổi: [{k:'set'|'update'|'delete', p:'bộ/mã', v:{...}}]. Hai người ghi cùng lúc thì xếp hàng. */
function applyOps(ops) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = ss_().getSheetByName('data'), n = sh.getLastRow() - 1;
    const rows = n > 0 ? sh.getRange(2, 1, n, 2).getValues() : [];
    const at = {}; rows.forEach((r, i) => { at[r[0]] = i; });
    const dirty = {}, first = rows.length;
    let removed = false;
    ops.forEach(o => {
      if (!SETS.includes(String(o.p).split('/')[0])) throw new Error('Không ghi được: ' + o.p);
      const i = at[o.p];
      if (o.k === 'delete') { if (i !== undefined) { rows[i] = ['', '']; delete at[o.p]; removed = true; } return; }
      if (o.k === 'update' && i === undefined) throw new Error('Mục này không còn tồn tại, tải lại trang.');
      const s = JSON.stringify(o.k === 'update' ? Object.assign(JSON.parse(rows[i][1]), o.v) : o.v);
      if (s.length > 49000) throw new Error('Nội dung quá dài, rút gọn rồi lưu lại.');
      if (i === undefined) { at[o.p] = rows.length; rows.push([o.p, s]); } else { rows[i] = [o.p, s]; dirty[i] = 1; }
    });
    const need = rows.length + 1 - sh.getMaxRows();
    if (need > 0) sh.insertRowsAfter(sh.getMaxRows(), need + 500);
    const logs = rows.filter(r => String(r[0]).startsWith('logs/'));
    if (removed || logs.length > MAX_LOGS + 100) {
      const drop = {};
      logs.map(r => [JSON.parse(r[1]).at || '', r[0]]).sort((a, b) => a[0] < b[0] ? 1 : -1).slice(MAX_LOGS).forEach(x => { drop[x[1]] = 1; });
      const keep = rows.filter(r => r[0] && !drop[r[0]]);
      if (keep.length) sh.getRange(2, 1, keep.length, 2).setNumberFormat('@').setValues(keep);
      if (n > keep.length) sh.getRange(2 + keep.length, 1, n - keep.length, 2).clearContent();
    } else {
      Object.keys(dirty).forEach(i => sh.getRange(2 + Number(i), 1, 1, 2).setValues([rows[i]]));
      if (rows.length > first) sh.getRange(2 + first, 1, rows.length - first, 2).setNumberFormat('@').setValues(rows.slice(first));
    }
    const version = (Number(sh.getRange('C1').getValue()) || 0) + 1;
    sh.getRange('C1').setValue(version);
    SpreadsheetApp.flush();
    return { version };
  } finally { lock.releaseLock(); }
}

/** Đọc một vùng của file Checklist để đối chiếu. */
function readChecklist(range) {
  const i = range.lastIndexOf('!'), sh = SpreadsheetApp.openById(CHECKLIST_ID).getSheetByName(range.slice(0, i));
  if (!sh) throw new Error('Không thấy sheet ' + range.slice(0, i));
  return sh.getRange(range.slice(i + 1)).getDisplayValues();
}
