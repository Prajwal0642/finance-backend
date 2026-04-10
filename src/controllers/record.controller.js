const RecordModel = require('../models/record.model');

const listRecords = async (req, res, next) => {
  try {
    const { type, category, startDate, endDate, page, limit } = req.query;
    const result = await RecordModel.findAll({
      type,
      category,
      startDate,
      endDate,
      page: parseInt(page) || 1,
      limit: parseInt(limit) || 20,
    });
    res.json({ ...result, page: parseInt(page) || 1, limit: parseInt(limit) || 20 });
  } catch (err) {
    next(err);
  }
};

const getRecord = async (req, res, next) => {
  try {
    const record = await RecordModel.findById(req.params.id);
    if (!record) return res.status(404).json({ error: 'Record not found.' });
    res.json({ record });
  } catch (err) {
    next(err);
  }
};

const createRecord = async (req, res, next) => {
  try {
    const { amount, type, category, record_date, notes } = req.body;
    const record = await RecordModel.create({
      amount,
      type,
      category,
      record_date,
      notes,
      created_by: req.user.id,
    });
    res.status(201).json({ message: 'Record created.', record });
  } catch (err) {
    next(err);
  }
};

const updateRecord = async (req, res, next) => {
  try {
    const { amount, type, category, record_date, notes } = req.body;
    const record = await RecordModel.update(req.params.id, {
      amount,
      type,
      category,
      record_date,
      notes,
    });
    if (!record) return res.status(404).json({ error: 'Record not found.' });
    res.json({ message: 'Record updated.', record });
  } catch (err) {
    next(err);
  }
};

const deleteRecord = async (req, res, next) => {
  try {
    const record = await RecordModel.softDelete(req.params.id);
    if (!record) return res.status(404).json({ error: 'Record not found.' });
    res.json({ message: 'Record deleted.' });
  } catch (err) {
    next(err);
  }
};

module.exports = { listRecords, getRecord, createRecord, updateRecord, deleteRecord };
