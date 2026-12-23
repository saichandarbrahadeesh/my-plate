// My plate: saves meals in this Google Sheet and keeps one calendar entry a day.
const TZ = 'Asia/Kolkata';           // time zone of the person who uses the page
const CAL_NAME = 'My plate';
const ICON = '🍽️';                    // shown before the score in Calendar
const MEALS = ['breakfast', 'lunch', 'dinner', 'snacks'];
const HEAD = { Meals: ['Date', 'Meal', 'Finished', 'Foods', 'Phone time', 'Saved time', 'Data'], Days: ['Date', 'Score', 'Calendar entry'] };

function onOpen() {
  SpreadsheetApp.getUi().createMenu('My plate')
    .addItem('1. Set up', 'setup').addItem('2. Show the key', 'showKey')
      .addItem('3. Update old calendar entries', 'retitle')
    .addSeparator().addItem('Make a new key (old link stops)', 'newKey').addToUi();
}

// Safe to run more than one time.
function setup() {
  const p = PropertiesService.getScriptProperties(), ss = SpreadsheetApp.getActiveSpreadsheet();
  p.setProperty('SHEET', ss.getId());
  Object.keys(HEAD).forEach(n => {
    if (ss.getSheetByName(n)) return;
    const s = ss.insertSheet(n);
    s.getRange(1, 1, s.getMaxRows(), HEAD[n].length).setNumberFormat('@');
    s.getRange(1, 1, 1, HEAD[n].length).setValues([HEAD[n]]).setFontWeight('bold');
    s.setFrozenRows(1);
  });
  if (!p.getProperty('KEY')) p.setProperty('KEY', makeKey_());
  if (!p.getProperty('CAL')) p.setProperty('CAL', CalendarApp.createCalendar(CAL_NAME, { timeZone: TZ }).getId());
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'closeDay').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('closeDay').timeBased().everyDays(1).atHour(22).inTimezone(TZ).create();
  showKey();
}
function makeKey_() { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 40); }
function showKey() {
  const k = PropertiesService.getScriptProperties().getProperty('KEY');
  SpreadsheetApp.getUi().alert(k ? 'Add this to the end of your page link:\n\n#k=' + k : 'Run "1. Set up" first.');
}
function newKey() { PropertiesService.getScriptProperties().setProperty('KEY', makeKey_()); showKey(); }

// The page sends changed meals here and gets back what is new.
function doPost(e) {
  const p = PropertiesService.getScriptProperties();
  let q; try { q = JSON.parse(e.postData.contents); } catch (x) { return out_({ error: 'bad' }); }
  if (!p.getProperty('KEY') || q.k !== p.getProperty('KEY')) return out_({ error: 'key' });
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return out_({ error: 'busy' });
  try {
    const sh = SpreadsheetApp.openById(p.getProperty('SHEET')).getSheetByName('Meals');
    const rows = read_(sh), at = {}, now = Date.now(), days = {};
    rows.forEach((r, i) => at[r[0] + r[1]] = i);
    (Array.isArray(q.recs) ? q.recs : []).slice(0, 200).filter(ok_).forEach(r => {
      const i = at[r.d + r.m];
      if (i !== undefined && Number(rows[i][4]) >= r.t) return;   // the Sheet already has a newer one
      const row = [r.d, r.m, r.ok ? 'yes' : 'no', String(r.f || '').replace(/^[=+\-@\s]+/, '').slice(0, 300), String(r.t), String(now), JSON.stringify(r.g)];
      const n = i === undefined ? rows.push(row) - 1 : i;
      rows[n] = row; at[r.d + r.m] = n; days[r.d] = 1;
      sh.getRange(n + 2, 1, 1, row.length).setNumberFormat('@').setValues([row]);
    });
    SpreadsheetApp.flush();
    // A calendar problem must never stop the saving.
    Object.keys(days).forEach(d => { try { day_(d, rows); } catch (x) { console.error(d, x); } });
    const since = Number(q.since) || 0;
    return out_({ now: now, recs: rows.filter(r => Number(r[5]) > since).map(r => ({ d: r[0], m: r[1], ok: r[2] === 'yes', t: Number(r[4]), g: JSON.parse(r[6]) })) });
  } finally { lock.releaseLock(); }
}
function ok_(r) {
  return r && /^\d{4}-\d{2}-\d{2}$/.test(r.d) && MEALS.includes(r.m) && Number.isFinite(r.t) && Array.isArray(r.g) && r.g.length === 3 &&
    r.g.every(a => Array.isArray(a) && a.length < 5 && a.every(x => /^[a-z0-9]{2,6}$/.test(x)));
}
function read_(sh) { const n = sh.getLastRow(); return n < 2 ? [] : sh.getRange(2, 1, n - 1, sh.getLastColumn()).getValues().map(r => r.map(String)); }

// One line in "Days" and one calendar entry for each day.
function day_(d, rows) {
  const p = PropertiesService.getScriptProperties();
  const sh = SpreadsheetApp.openById(p.getProperty('SHEET')).getSheetByName('Days'), list = read_(sh);
  const score = rows.filter(r => r[0] === d && r[2] === 'yes').length + '/4', title = ICON + ' ' + score + ' Meal plan completed';
  let i = list.findIndex(r => r[0] === d);
  if (i >= 0 && list[i][1] === score && list[i][2]) return;
  let id = i >= 0 ? list[i][2] : '';
  if (i < 0) i = list.length;
  const put = () => sh.getRange(i + 2, 1, 1, 3).setNumberFormat('@').setValues([[d, score, id]]);
  put();
  const cal = CalendarApp.getCalendarById(p.getProperty('CAL')), ev = id && cal.getEventById(id);
  if (ev) ev.setTitle(title);
  else { const a = d.split('-').map(Number); id = cal.createAllDayEvent(title, new Date(a[0], a[1] - 1, a[2], 12)).getId(); put(); }
}
// Gives every past calendar entry the current title style.
function retitle() {
  const p = PropertiesService.getScriptProperties(), ss = SpreadsheetApp.openById(p.getProperty('SHEET'));
  const cal = CalendarApp.getCalendarById(p.getProperty('CAL'));
  let n = 0;
  read_(ss.getSheetByName('Days')).forEach(r => {
    const ev = r[2] && cal.getEventById(r[2]);
    if (ev) { ev.setTitle(ICON + ' ' + r[1] + ' Meal plan completed'); n++; }
  });
  SpreadsheetApp.getUi().alert(n + ' calendar entries updated.');
}
// Runs each night, so a day with no meals also gets its 0/4.
function closeDay() {
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const sh = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET')).getSheetByName('Meals');
    day_(Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'), read_(sh));
  } finally { lock.releaseLock(); }
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
