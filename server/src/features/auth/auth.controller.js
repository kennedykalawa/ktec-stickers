import { loginAdmin, setupInitialAdmin } from './auth.service.js';

export async function handleLogin(req, res, next) {
  try {
    const result = await loginAdmin(req.body || {});
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function handleSetup(req, res, next) {
  try {
    const admin = await setupInitialAdmin(req.body || {});
    res.status(201).json({ admin });
  } catch (err) {
    next(err);
  }
}

export function handleMe(req, res) {
  res.json({ admin: req.admin });
}
