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
    res.status(201).json({ sheet });
  } catch (err) {
    next(err);
  }
}

export async function handleMarkPrinted(req, res, next) {
  try {
    const sheet = await markSheetAsPrinted(Number(req.params.id));
    res.json({ sheet });
  } catch (err) {
    next(err);
  }
}
