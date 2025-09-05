import express from 'express';
import { db } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { stringify } from 'csv-stringify/sync';

const router = express.Router();

router.post('/', requireAuth, (req, res) => {
  const { damaged_report_id, part_number, plate_id, color } = req.body;
  let pn = part_number, pid = plate_id, col = color;

  if (damaged_report_id) {
    const dr = db.prepare('SELECT * FROM damaged_reports WHERE id = ?').get(damaged_report_id);
    if (!dr) return res.status(404).json({ error: 'Damaged report not found' });
    pn = dr.part_number; pid = dr.plate_id; col = dr.color;
  }

  if (!pn || !pid || !col) return res.status(400).json({ error: 'Missing fields' });

  const stmt = db.prepare(`
    INSERT INTO remake_requests (damaged_report_id, part_number, plate_id, color, requested_by_id)
    VALUES (?, ?, ?, ?, ?)
  `);
  const info = stmt.run(damaged_report_id || null, pn.trim(), pid.trim(), col.trim(), req.user.id);

  const created = db.prepare(`
    SELECT rr.*, u.username as requested_by_username, u.name as requested_by_name
    FROM remake_requests rr
    JOIN users u ON u.id = rr.requested_by_id
    WHERE rr.id = ?
  `).get(info.lastInsertRowid);

  res.status(201).json({ request: created });
});

router.get('/', requireAuth, (req, res) => {
  const { status, limit = 50, offset = 0 } = req.query;
  let sql = `
    SELECT rr.*,
           u1.username as requested_by_username, u1.name as requested_by_name,
           u2.username as approved_by_username, u2.name as approved_by_name
    FROM remake_requests rr
    JOIN users u1 ON u1.id = rr.requested_by_id
    LEFT JOIN users u2 ON u2.id = rr.approved_by_id
  `;
  const params = [];
  if (status) {
    sql += ` WHERE rr.status = ?`;
    params.push(status);
  }
  sql += ` ORDER BY rr.requested_at DESC LIMIT ? OFFSET ?`;
  params.push(Number(limit), Number(offset));
  const rows = db.prepare(sql).all(...params);
  res.json({ requests: rows });
});

router.post('/:id/approve', requireAuth, requireRole(['supervisor','lead']), (req, res) => {
  const { id } = req.params;
  const upd = db.prepare(`
    UPDATE remake_requests SET status = 'Approved', approved_by_id = ?, approved_at = CURRENT_TIMESTAMP
    WHERE id = ? AND status = 'Pending'
  `);
  const info = upd.run(req.user.id, id);
  if (info.changes === 0) return res.status(400).json({ error: 'Request not found or not pending' });
  const row = db.prepare(`
    SELECT rr.*,
           u1.username as requested_by_username, u1.name as requested_by_name,
           u2.username as approved_by_username, u2.name as approved_by_name
    FROM remake_requests rr
    JOIN users u1 ON u1.id = rr.requested_by_id
    LEFT JOIN users u2 ON u2.id = rr.approved_by_id
    WHERE rr.id = ?
  `).get(id);
  res.json({ request: row });
});

router.post('/:id/reject', requireAuth, requireRole(['supervisor','lead']), (req, res) => {
  const { id } = req.params;
  const upd = db.prepare(`
    UPDATE remake_requests SET status = 'Rejected', approved_by_id = ?, approved_at = CURRENT_TIMESTAMP
    WHERE id = ? AND status = 'Pending'
  `);
  const info = upd.run(req.user.id, id);
  if (info.changes === 0) return res.status(400).json({ error: 'Request not found or not pending' });
  const row = db.prepare(`
    SELECT rr.*,
           u1.username as requested_by_username, u1.name as requested_by_name,
           u2.username as approved_by_username, u2.name as approved_by_name
    FROM remake_requests rr
    JOIN users u1 ON u1.id = rr.requested_by_id
    LEFT JOIN users u2 ON u2.id = rr.approved_by_id
    WHERE rr.id = ?
  `).get(id);
  res.json({ request: row });
});

router.get('/export.csv', requireAuth, requireRole(['supervisor','lead']), (req, res) => {
  const rows = db.prepare(`
    SELECT rr.id, rr.part_number, rr.plate_id, rr.color, rr.status, rr.requested_at,
           rr.approved_at,
           u1.username as requested_by_username, u1.name as requested_by_name,
           u2.username as approved_by_username, u2.name as approved_by_name
    FROM remake_requests rr
    JOIN users u1 ON u1.id = rr.requested_by_id
    LEFT JOIN users u2 ON u2.id = rr.approved_by_id
    ORDER BY rr.requested_at DESC
  `).all();

  const csv = stringify(rows, { header: true });
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="remake_requests.csv"');
  res.send(csv);
});


router.get('/export.xlsx', requireAuth, requireRole(['supervisor','lead']), async (req, res) => {
  const { from, to } = req.query;
  let where = '';
  const params = [];
  if (from) { where += (where ? ' AND ' : ' WHERE ') + 'rr.requested_at >= ?'; params.push(new Date(from).toISOString()); }
  if (to)   { where += (where ? ' AND ' : ' WHERE ') + 'rr.requested_at <= ?'; params.push(new Date(to).toISOString()); }

  const rows = db.prepare(`
    SELECT rr.id, rr.part_number, rr.plate_id, rr.color, rr.status, rr.requested_at,
           rr.approved_at,
           u1.username as requested_by_username, u1.name as requested_by_name,
           u2.username as approved_by_username, u2.name as approved_by_name
    FROM remake_requests rr
    JOIN users u1 ON u1.id = rr.requested_by_id
    LEFT JOIN users u2 ON u2.id = rr.approved_by_id
    ${where}
    ORDER BY rr.requested_at DESC
  `).all(...params);

  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Remake Requests');

  ws.columns = [
    { header: 'ID', key: 'id' },
    { header: 'Part Number', key: 'part_number' },
    { header: 'Plate ID', key: 'plate_id' },
    { header: 'Color', key: 'color' },
    { header: 'Status', key: 'status' },
    { header: 'Requested At', key: 'requested_at' },
    { header: 'Approved At', key: 'approved_at' },
    { header: 'Requested By (username)', key: 'requested_by_username' },
    { header: 'Requested By (name)', key: 'requested_by_name' },
    { header: 'Approved By (username)', key: 'approved_by_username' },
    { header: 'Approved By (name)', key: 'approved_by_name' },
  ];
  rows.forEach(r => ws.addRow(r));

  ws.columns.forEach(col => { 
    let max = col.header.length;
    col.eachCell({ includeEmpty: true }, cell => { max = Math.max(max, (cell.value ? String(cell.value).length : 0)); });
    col.width = Math.min(Math.max(12, max + 2), 50);
  });

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="remake_requests.xlsx"');

  await wb.xlsx.write(res);
  res.end();
});


export default router;
