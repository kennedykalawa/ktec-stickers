import { createPrintSheet, getAllSheets, markSheetAsPrinted } from './sheets.service.js';

export async function handleListSheets(_req, res, next) {
  try {
    const sheets = await getAllSheets();
    res.json({ sheets });
  } catch (err) {
    next(err);
  }
}

export async function handleCreateSheet(req, res, next) {
  try {
    const sheet = await createPrintSheet(req.body || {});
