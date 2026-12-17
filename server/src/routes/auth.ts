import { Router } from 'express';
import { z } from 'zod';
import { clearSession, hashPassword, issueSession, requireAuth, verifyPassword, type AuthUser } from '../auth';
import { many, one } from '../db';
import { asyncHandler, badRequest, unauthorized } from '../errors';

const router = Router();

interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  display_name: string;
  role: string;
}

const toAuthUser = (row: UserRow): AuthUser => ({
  id: row.id,
  email: row.email,
  displayName: row.display_name,
  role: row.role === 'admin' ? 'admin' : 'user',
});

const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email('Email không hợp lệ.'),
  password: z.string().min(8, 'Mật khẩu tối thiểu 8 ký tự.').max(72, 'Mật khẩu tối đa 72 ký tự.'),
  displayName: z.string().trim().min(2, 'Tên hiển thị tối thiểu 2 ký tự.').max(40),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Email không hợp lệ.'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu.'),
});

const updateSchema = z.object({
  displayName: z.string().trim().min(2).max(40).optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8, 'Mật khẩu mới tối thiểu 8 ký tự.').max(72).optional(),
});

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const data = registerSchema.parse(req.body);

    const existing = await one('SELECT id FROM users WHERE email = $1', [data.email]);
    if (existing) throw badRequest('Email này đã được đăng ký.');

    const row = await one<UserRow>(
      `INSERT INTO users (email, password_hash, display_name)
       VALUES ($1, $2, $3)
       RETURNING id, email, password_hash, display_name, role`,
      [data.email, await hashPassword(data.password), data.displayName],
    );
    if (!row) throw badRequest('Không tạo được tài khoản.');

    const user = toAuthUser(row);
    issueSession(res, user);
    res.status(201).json({ user });
  }),
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const data = loginSchema.parse(req.body);
    const row = await one<UserRow>(
      'SELECT id, email, password_hash, display_name, role FROM users WHERE email = $1',
      [data.email],
    );
    if (!row) throw unauthorized('Email hoặc mật khẩu không đúng.');

    const valid = await verifyPassword(data.password, row.password_hash);
    if (!valid) throw unauthorized('Email hoặc mật khẩu không đúng.');

    const user = toAuthUser(row);
    issueSession(res, user);
    res.json({ user });
  }),
);

router.post('/logout', (_req, res) => {
  clearSession(res);
  res.json({ ok: true });
});

router.get('/me', (req, res) => {
  res.json({ user: req.user ?? null });
});

router.patch(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const data = updateSchema.parse(req.body);
    const current = req.user as AuthUser;

    if (data.displayName) {
      await many('UPDATE users SET display_name = $1 WHERE id = $2', [data.displayName, current.id]);
      current.displayName = data.displayName;
    }

    if (data.newPassword) {
      const row = await one<UserRow>('SELECT id, email, password_hash, display_name, role FROM users WHERE id = $1', [
        current.id,
      ]);
      if (!row) throw unauthorized();
      const valid = data.currentPassword ? await verifyPassword(data.currentPassword, row.password_hash) : false;
      if (!valid) throw badRequest('Mật khẩu hiện tại không đúng.');
      await many('UPDATE users SET password_hash = $1 WHERE id = $2', [await hashPassword(data.newPassword), current.id]);
    }

    res.json({ user: current });
  }),
);

export default router;
