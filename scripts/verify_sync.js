// 任务 3.2 校验：web/rfmap_admin.html 的 mockData 与 backend/schema.sql 种子数据逐字段全等比对
'use strict';
const fs = require('fs');
const path = require('path');

const admin = fs.readFileSync(path.join(__dirname, '..', 'web', 'rfmap_admin.html'), 'utf8');
const m = admin.match(/var mockData = (\[[\s\S]*?\n\]);/);
if (!m) throw new Error('未找到 mockData');
const mockData = new Function('return ' + m[1])();

const schema = fs.readFileSync(path.join(__dirname, '..', 'backend', 'schema.sql'), 'utf8');
const ins = schema.match(/INSERT INTO atolls[\s\S]*?VALUES([\s\S]*?);/)[1];
function splitFields(s) {
  const out = []; let cur = '', inStr = false;
  for (const ch of s) {
    if (ch === "'") { inStr = !inStr; cur += ch; continue; }
    if (ch === ',' && !inStr) { out.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  out.push(cur.trim());
  return out;
}
function unquote(s) { return s.startsWith("'") && s.endsWith("'") ? s.slice(1, -1) : s; }
const rows = [];
const re = /\(([^()]*)\)/g; let t;
while ((t = re.exec(ins)) !== null) {
  const [dr_code, name, type, lat_zone, temp, years, length, description, image_path, lat, lon, is_target] =
    splitFields(t[1]).map(unquote);
  rows.push({
    dr_code, name, type, lat_zone, temp: Number(temp), years: Number(years),
    length: Number(length), description, image_path,
    lat: lat === 'NULL' ? null : Number(lat), lon: lon === 'NULL' ? null : Number(lon),
    is_target: Number(is_target),
  });
}

let ok = rows.length === mockData.length;
console.log(`行数: schema=${rows.length} mock=${mockData.length}`);
for (let i = 0; i < Math.min(rows.length, mockData.length); i++) {
  const a = rows[i], b = mockData[i];
  for (const k of Object.keys(a)) {
    if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) {
      ok = false;
      console.log(`✗ 行${i + 1} (${a.dr_code}) 字段 ${k}: schema=${JSON.stringify(a[k])} mock=${JSON.stringify(b[k])}`);
    }
  }
}
console.log(ok ? '全字段比对一致 ✓' : '存在不一致 ✗');
const picked = mockData.filter(a => a.type === '环礁' && a.lat_zone === '低纬' && a.temp >= 26 && a.years >= 5).map(a => a.dr_code);
console.log('mockData 四维筛选:', picked.join(' / '), picked.length === 3 && picked.join() === 'DR-107,DR-113,DR-101' ? '✓' : '✗');
process.exit(ok ? 0 : 1);
