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
