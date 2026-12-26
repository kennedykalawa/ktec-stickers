import { loginAdmin, setupInitialAdmin } from './auth.service.js';

export async function handleLogin(req, res, next) {
  try {
    const result = await loginAdmin(req.body || {});
    res.json(result);
  } catch (err) {
    next(err);
  }
}

