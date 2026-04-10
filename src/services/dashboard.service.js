const db = require('../config/db');

/**
 * Returns high-level financial summary (income, expenses, net balance).
 */
const getSummary = async () => {
  const { rows } = await db.query(`
    SELECT
      COALESCE(SUM(CASE WHEN type = 'income'  THEN amount ELSE 0 END), 0) AS total_income,
      COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS total_expenses
    FROM financial_records
    WHERE is_deleted = FALSE
  `);

  const { total_income, total_expenses } = rows[0];
  return {
    total_income: parseFloat(total_income),
    total_expenses: parseFloat(total_expenses),
    net_balance: parseFloat(total_income) - parseFloat(total_expenses),
  };
};

/**
 * Returns total amount grouped by category.
 */
const getCategoryTotals = async () => {
  const { rows } = await db.query(`
    SELECT category, type,
           SUM(amount) AS total
    FROM financial_records
    WHERE is_deleted = FALSE
    GROUP BY category, type
    ORDER BY total DESC
  `);
  return rows.map((r) => ({ ...r, total: parseFloat(r.total) }));
};

/**
 * Returns the N most recent records.
 */
const getRecentActivity = async (limit = 10) => {
  const { rows } = await db.query(
    `SELECT r.id, r.amount, r.type, r.category, r.record_date, r.notes,
            u.name AS created_by_name
     FROM financial_records r
     LEFT JOIN users u ON r.created_by = u.id
     WHERE r.is_deleted = FALSE
     ORDER BY r.record_date DESC, r.created_at DESC
     LIMIT $1`,
    [limit]
  );
  return rows;
};

/**
 * Returns monthly totals for income and expenses for the given year.
 */
const getMonthlyTrends = async (year) => {
  const targetYear = year || new Date().getFullYear();
  const { rows } = await db.query(
    `SELECT
       TO_CHAR(record_date, 'YYYY-MM') AS month,
       type,
       SUM(amount) AS total
     FROM financial_records
     WHERE is_deleted = FALSE
       AND EXTRACT(YEAR FROM record_date) = $1
     GROUP BY month, type
     ORDER BY month`,
    [targetYear]
  );
  return rows.map((r) => ({ ...r, total: parseFloat(r.total) }));
};

/**
 * Returns weekly totals for the last N weeks.
 */
const getWeeklyTrends = async (weeks = 8) => {
  const { rows } = await db.query(
    `SELECT
       TO_CHAR(DATE_TRUNC('week', record_date), 'YYYY-MM-DD') AS week_start,
       type,
       SUM(amount) AS total
     FROM financial_records
     WHERE is_deleted = FALSE
       AND record_date >= NOW() - INTERVAL '${weeks} weeks'
     GROUP BY week_start, type
     ORDER BY week_start`,
    []
  );
  return rows.map((r) => ({ ...r, total: parseFloat(r.total) }));
};

module.exports = {
  getSummary,
  getCategoryTotals,
  getRecentActivity,
  getMonthlyTrends,
  getWeeklyTrends,
};
