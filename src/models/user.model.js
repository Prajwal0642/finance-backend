const db = require('../config/db');

class UserModel {
  static async findAll({ page = 1, limit = 20 } = {}) {
    const offset = (page - 1) * limit;
    const { rows } = await db.query(
      `SELECT id, name, email, role, is_active, created_at
       FROM users
       ORDER BY created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    const count = await db.query('SELECT COUNT(*) FROM users');
    return { users: rows, total: parseInt(count.rows[0].count) };
  }

  static async findById(id) {
    const { rows } = await db.query(
      'SELECT id, name, email, role, is_active, created_at, updated_at FROM users WHERE id = $1',
      [id]
    );
    return rows[0] || null;
  }

  static async findByEmail(email) {
    const { rows } = await db.query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );
    return rows[0] || null;
  }

  static async create({ name, email, password, role = 'viewer' }) {
    const { rows } = await db.query(
      `INSERT INTO users (name, email, password, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role, is_active, created_at`,
      [name, email, password, role]
    );
    return rows[0];
  }

  static async update(id, fields) {
    const allowed = ['name', 'email', 'role', 'is_active'];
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
      `UPDATE users SET ${setClauses.join(', ')}
       WHERE id = $${idx}
       RETURNING id, name, email, role, is_active, updated_at`,
      values
    );
    return rows[0] || null;
  }

  static async delete(id) {
    const { rowCount } = await db.query('DELETE FROM users WHERE id = $1', [id]);
    return rowCount > 0;
  }
}

module.exports = UserModel;
