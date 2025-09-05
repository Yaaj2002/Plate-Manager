import express from 'express';
import { db } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { stringify } from 'csv-stringify/sync';

const router = express.Router();

router.post('/', requireAuth, (req, res) => {
  const {
    part_number, plate_id, color,
    damage_type, reason, comment,
    datetime_damaged
  } = req.body;

  if (!part_number || !plate_id || !color || !damage_type || !datetime_damaged) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  if (!['Damaged','Process Error'].includes(damage_type)) {
    return res.status(400).json({ error: 'Invalid damage_type' });
  }

  const stmt = db.prepare(`
    INSERT INTO damaged_reports
    (part_number, plate_id, color, damage_type, reason, comment, datetime_damaged, operator_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const info = stmt.run(
    part_number.trim(), plate_id.trim(), color.trim(), damage_type, reason || null, comment || null, datetime_damaged, req.user.id
  );

  const created = db.prepare(`
    SELECT dr.*, u.username as operator_username, u.name as operator_name
    FROM damaged_reports dr
    JOIN users u ON u.id = dr.operator_id
    WHERE dr.id = ?
  `).get(info.lastInsertRowid);

  res.status(201).json({ report: created });
});

router.get('/', requireAuth, (req, res) => {
  const { q, limit = 50, offset = 0 } = req.query;
  let sql = `
    SELECT dr.*, u.username as operator_username, u.name as operator_name
    FROM damaged_reports dr
    JOIN users u ON u.id = dr.operator_id
  `;
  const params = [];
  if (q) {
    sql += ` WHERE dr.part_number LIKE ? OR dr.plate_id LIKE ? OR dr.color LIKE ?`;
    const like = `%${q}%`;
    params.push(like, like, like);
  }
  sql += ` ORDER BY dr.created_at DESC LIMIT ? OFFSET ?`;
  params.push(Number(limit), Number(offset));
  const rows = db.prepare(sql).all(...params);
  res.json({ reports: rows });
});

router.get('/export.csv', requireAuth, requireRole(['supervisor','lead']), (req, res) => {
  const rows = db.prepare(`
    SELECT dr.id, dr.part_number, dr.plate_id, dr.color, dr.damage_type, dr.reason, dr.comment,
           dr.datetime_damaged, dr.created_at, u.username as operator_username, u.name as operator_name
    FROM damaged_reports dr
    JOIN users u ON u.id = dr.operator_id
    ORDER BY dr.created_at DESC
  `).all();

  const csv = stringify(rows, { header: true });
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="damaged_reports.csv"');
  res.send(csv);
});


router.get('/export.xlsx', requireAuth, requireRole(['supervisor','lead']), async (req, res) => {
  const { from, to } = req.query;
  let where = '';
  const params = [];
  if (from) { where += (where ? ' AND ' : ' WHERE ') + 'datetime_damaged >= ?'; params.push(new Date(from).toISOString()); }
  if (to)   { where += (where ? ' AND ' : ' WHERE ') + 'datetime_damaged <= ?'; params.push(new Date(to).toISOString()); }

  const rows = db.prepare(`
    SELECT dr.id, dr.part_number, dr.plate_id, dr.color, dr.damage_type, dr.reason, dr.comment,
           dr.datetime_damaged, dr.created_at, u.username as operator_username, u.name as operator_name
    FROM damaged_reports dr
    JOIN users u ON u.id = dr.operator_id
    ${where}
    ORDER BY dr.created_at DESC
  `).all(...params);

  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Damaged Reports');

  ws.columns = [
    { header: 'ID', key: 'id' },
    { header: 'Part Number', key: 'part_number' },
    { header: 'Plate ID', key: 'plate_id' },
    { header: 'Color', key: 'color' },
    { header: 'Damage Type', key: 'damage_type' },
    { header: 'Reason', key: 'reason' },
    { header: 'Comment', key: 'comment' },
    { header: 'Date/Time Damaged', key: 'datetime_damaged' },
    { header: 'Created At', key: 'created_at' },
    { header: 'Operator Username', key: 'operator_username' },
    { header: 'Operator Name', key: 'operator_name' },
  ];
  rows.forEach(r => ws.addRow(r));

  // Autofit
  ws.columns.forEach(col => { 
    let max = col.header.length;
    col.eachCell({ includeEmpty: true }, cell => { max = Math.max(max, (cell.value ? String(cell.value).length : 0)); });
    col.width = Math.min(Math.max(12, max + 2), 50);
  });

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="damaged_reports.xlsx"');

  await wb.xlsx.write(res);
  res.end();
});


export default router;
