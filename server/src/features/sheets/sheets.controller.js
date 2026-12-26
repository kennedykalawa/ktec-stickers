import { recordAudit } from '../audit/audit.service.js';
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
    await recordAudit({
      req,
      action: 'SHEET_SAVED',
      target: `sheet:${sheet.id}`,
      details: { title: sheet.title, count: sheet.layout?.length || 0 },
    });
    res.status(201).json({ sheet });
  } catch (err) {
    next(err);
  }
}

export async function handleMarkPrinted(req, res, next) {
  try {
    const sheet = await markSheetAsPrinted(Number(req.params.id));
    await recordAudit({ req, action: 'SHEET_PRINTED', target: `sheet:${sheet.id}` });
    res.json({ sheet });
  } catch (err) {
    next(err);
  }
}
