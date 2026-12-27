/* ============================================================
 * server.js — ReefTrace 后端入口（rfmap.org 假互联网遗留服务器演出载体）
 * 对应 spec.md §1.1、backend/api.md、backend/proposal.md
 * 职责：dotenv 配置 + cors 跨域 + GET /api/atolls（动态 WHERE 过滤）
 * ============================================================ */
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const mysql = require('mysql2/promise');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

/* 环礁图片静态托管（2026-12-27，image_url 双链路）：项目根 assets/ 暴露为 /assets，
 * http://localhost:3000/assets/atolls/DR-001青螺礁.png 可访问（api.md §1.3 image_url） */
app.use('/assets', express.static(path.join(__dirname, '..', 'assets')));

/* 连接池：复用连接，进程退出时由 mysql2 自行回收 */
const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'reeftrace_db',
  waitForConnections: true,
  connectionLimit: 10,
});

/* ------------------------------------------------------------
 * GET /api/atolls — 环礁档案列表（backend/api.md §1）
 * Query（全部可选，AND 组合）：
 *   type     String  环礁型，精确匹配
 *   lat_zone String  纬度带，精确匹配
 *   temp     Number  水温下限（temp >= 传入值）
 *   years    String  'multi' → years >= 5（有多年数据）；数字 → 精确匹配
 * 动态 WHERE：条件数组 + ? 占位参数，杜绝字符串拼接注入
 * ---------------------------------------------------------- */
app.get('/api/atolls', async (req, res) => {
  try {
    const conditions = [];
    const params = [];

    const { type, lat_zone, temp, years } = req.query;

    if (type) {
      conditions.push('type = ?');
      params.push(type);
    }
    if (lat_zone) {
      conditions.push('lat_zone = ?');
      params.push(lat_zone);
    }
    if (temp !== undefined && temp !== '') {
      const t = Number(temp);
      if (Number.isNaN(t)) {
        return res.status(200).json({ status: 'success', code: 200, count: 0, data: [] });
      }
      conditions.push('temp >= ?');
      params.push(t);
    }
    if (years) {
      if (years === 'multi') {
        conditions.push('years >= ?');
        params.push(5);
      } else {
        const y = Number(years);
        if (!Number.isNaN(y)) {
          conditions.push('years = ?');
          params.push(y);
        }
      }
    }

    const whereSql = conditions.length ? ' WHERE ' + conditions.join(' AND ') : '';
    const [rows] = await pool.query('SELECT * FROM atolls' + whereSql, params);

    /* DECIMAL 列在 mysql2 中默认返回字符串，归一化为 Number（api.md §1.3 类型口径） */
    const NUMERIC_FIELDS = ['temp', 'length', 'lat', 'lon'];
    const data = rows.map((row) => {
      const out = { ...row };
      NUMERIC_FIELDS.forEach((f) => {
        if (out[f] !== null && out[f] !== undefined) out[f] = Number(out[f]);
      });
      return out;
    });

    res.json({ status: 'success', code: 200, count: data.length, data });
  } catch (err) {
    console.error('[/api/atolls] query failed:', err.message);
    res.status(500).json({ status: 'error', code: 500, msg: 'Internal Server Error' });
  }
});

/* 健康检查 */
app.get('/', (req, res) => {
  res.json({ status: 'success', service: 'reeftrace-backend', endpoints: ['/api/atolls'] });
});

app.listen(PORT, () => {
  console.log(`[reeftrace-backend] listening on http://localhost:${PORT}`);
  console.log(`[reeftrace-backend] db -> ${process.env.DB_NAME || 'reeftrace_db'} @ ${process.env.DB_HOST || '127.0.0.1'}:${process.env.DB_PORT || 3306}`);
});
