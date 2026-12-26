import { ALL_PERMISSIONS } from '../../shared/middleware/auth-guard.js';
import {
  createSubAdmin,
  getAllAdmins,
  loginAdmin,
  removeSubAdmin,
  updateSubAdmin,
} from './auth.service.js';

export async function handleLogin(req, res, next) {
  try {
    const result = await loginAdmin(req.body || {}, req);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export function handleMe(req, res) {
  res.json({ admin: req.admin });
}

export async function handleListAdmins(_req, res, next) {
  try {
    const admins = await getAllAdmins();
    res.json({ admins, availablePermissions: ALL_PERMISSIONS });
  } catch (err) {
    next(err);
  }
}

export async function handleCreateAdmin(req, res, next) {
  try {
    const admin = await createSubAdmin(req.body || {}, req.admin, req);
    res.status(201).json({ admin });
  } catch (err) {
    next(err);
  }
}

export async function handleUpdateAdmin(req, res, next) {
  try {
    const admin = await updateSubAdmin(Number(req.params.id), req.body || {}, req.admin, req);
    res.json({ admin });
  } catch (err) {
    next(err);
  }
}

export async function handleDeleteAdmin(req, res, next) {
  try {
    const result = await removeSubAdmin(Number(req.params.id), req.admin, req);
    res.json(result);
  } catch (err) {
    next(err);
  }
}
