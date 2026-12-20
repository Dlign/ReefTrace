// 任务 1.6 配套：从 backend/schema.sql 的种子 INSERT 派生 web/rfmap_admin.html 的 mockData，
// 保证两个环境的数据逐字一致（可重复运行，兼作 3.2 一致性校验的数据源）。
'use strict';
const fs = require('fs');
const path = require('path');

const schema = fs.readFileSync(path.join(__dirname, '..', 'backend', 'schema.sql'), 'utf8');
const m = schema.match(/INSERT INTO atolls[\s\S]*?VALUES([\s\S]*?);/);
if (!m) throw new Error('schema.sql 中未找到 atolls INSERT');
const tuples = [];
const re = /\(([^()]*)\)/g;
let t;
while ((t = re.exec(m[1])) !== null) tuples.push(t[1]);

function splitFields(s) {
  // 按“顶层逗号”切分（字符串内含中文逗号无碍，但字符串内可能有英文逗号——描述中未使用，直接切分）
  const out = [];
  let cur = '', inStr = false;
  for (const ch of s) {
    if (ch === "'") { inStr = !inStr; cur += ch; continue; }
    if (ch === ',' && !inStr) { out.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  out.push(cur.trim());
  return out;
}

function unquote(s) { return s.startsWith("'") && s.endsWith("'") ? s.slice(1, -1) : s; }
const rows = tuples.map(f => {
  const [dr_code, name, type, lat_zone, temp, years, length, description, image_path, lat, lon, is_target] = splitFields(f).map(unquote);
  return {
    dr_code, name, type, lat_zone, temp: Number(temp), years: Number(years),
    length: Number(length), description, image_path,
    lat: lat === 'NULL' ? null : Number(lat), lon: lon === 'NULL' ? null : Number(lon),
    is_target: Number(is_target),
  };
});
if (rows.length !== 30) throw new Error('种子行数异常: ' + rows.length);

function lit(v) {
  if (v === null) return 'null';
  if (typeof v === 'number') return String(v);
  return "'" + String(v).replace(/'/g, "\\'") + "'";
}
var lines = rows.map(r =>
  `  { dr_code:${lit(r.dr_code)}, name:${lit(r.name)}, type:${lit(r.type)}, lat_zone:${lit(r.lat_zone)}, temp:${r.temp}, years:${r.years},  length:${r.length}, description:${lit(r.description)}, image_path:${lit(r.image_path)}, lat:${lit(r.lat)}, lon:${lit(r.lon)}, is_target:${r.is_target} }`);

const adminPath = path.join(__dirname, '..', 'web', 'rfmap_admin.html');
let html = fs.readFileSync(adminPath, 'utf8');
const start = html.indexOf('var mockData = [');
const end = html.indexOf('];', start);
if (start < 0 || end < 0) throw new Error('rfmap_admin.html 中未定位到 mockData 块');
html = html.slice(0, start) + 'var mockData = [\n' + lines.join(',\n') + '\n' + html.slice(end);
fs.writeFileSync(adminPath, html);
console.log('mockData 已同步', rows.length, '条');

/* ---- 一致性自检：四维筛选恰剩 DR-107 / DR-113 / DR-101 ---- */
const picked = rows.filter(r => r.type === '环礁' && r.lat_zone === '低纬' && r.temp >= 26 && r.years >= 5);
console.log('四维筛选结果:', picked.map(r => r.dr_code).join(' / '));
const ok = picked.length === 3 && picked.every(r => ['DR-107', 'DR-113', 'DR-101'].includes(r.dr_code));
console.log(ok ? '四维筛选校验通过 ✓' : '四维筛选校验失败 ✗');
process.exit(ok ? 0 : 1);
