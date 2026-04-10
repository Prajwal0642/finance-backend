const db = require('../config/db');

class RecordModel {
  /**
   * Fetch records with optional filters and pagination.
   */
  static async findAll({ type, category, startDate, endDate, page = 1, limit = 20 } = {}) {
    const conditions = ['is_deleted = FALSE'];
    const values = [];
    let idx = 1;

    if (type) {
      conditions.push(`type = $${idx++}`);
      values.push(type);
    }
    if (category) {
      conditions.push(`category ILIKE $${idx++}`);
      values.push(`%${category}%`);
    }
    if (startDate) {
      conditions.push(`record_date >= $${idx++}`);
      values.push(startDate);
    }
    if (endDate) {
      conditions.push(`record_date <= $${idx++}`);
      values.push(endDate);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = (page - 1) * limit;

    const dataQuery = `
      SELECT r.*, u.name AS created_by_name
      FROM financial_records r
      LEFT JOIN users u ON r.created_by = u.id
      ${where}
      ORDER BY r.record_date DESC, r.created_at DESC
      LIMIT $${idx++} OFFSET $${idx}
    `;
    values.push(limit, offset);

    const countQuery = `SELECT COUNT(*) FROM financial_records ${where}`;
    const countValues = values.slice(0, -2); // exclude limit/offset

    const [data, count] = await Promise.all([
      db.query(dataQuery, values),
      db.query(countQuery, countValues),
    ]);

    return { records: data.rows, total: parseInt(count.rows[0].count) };
  }

  static async findById(id) {
    const { rows } = await db.query(
      `SELECT r.*, u.name AS created_by_name
       FROM financial_records r
       LEFT JOIN users u ON r.created_by = u.id
       WHERE r.id = $1 AND r.is_deleted = FALSE`,
      [id]
    );
    return rows[0] || null;
  }

  static async create({ amount, type, category, record_date, notes, created_by }) {
    const { rows } = await db.query(
      `INSERT INTO financial_records (amount, type, category, record_date, notes, created_by)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [amount, type, category, record_date, notes || null, created_by]
    );
    return rows[0];
  }

  static async update(id, fields) {
    const allowed = ['amount', 'type', 'category', 'record_date', 'notes'];
    const setClauses = [];
    const values = [];
    let idx = 1;

    for (const key of allowed) {
      if (fields[key] !== undefined) {
        setClauses.push(`${key} = $${idx++}`);
        values.push(fields[key]);
      }
    }

    if (setClauses.length === 0) return null;

    setClauses.push(`updated_at = NOW()`);
    values.push(id);

    const { rows } = await db.query(
      `UPDATE financial_records
       SET ${setClauses.join(', ')}
       WHERE id = $${idx} AND is_deleted = FALSE
       RETURNING *`,
      values
    );
    return rows[0] || null;
  }

  // Soft delete
  static async softDelete(id) {
    const { rows } = await db.query(
      `UPDATE financial_records
       SET is_deleted = TRUE, updated_at = NOW()
       WHERE id = $1 AND is_deleted = FALSE
       RETURNING id`,
      [id]
    );
    return rows[0] || null;
  }
}

module.exports = RecordModel;
