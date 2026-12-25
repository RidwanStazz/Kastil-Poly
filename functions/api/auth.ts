import {
  ensureBaseTables,
  getAuthUser,
  hashPassword,
  isValidUsername,
  jsonResponse,
  normalizeUsername,
  sanitizeAvatarId,
  sanitizeDisplayName,
  toPublicUser,
  verifyPassword,
  type PagesFunction,
  type UserRow,
} from './_db';

interface AuthBody {
  action?: string;
  username?: string;
  display_name?: string;
  password?: string;
  avatar_id?: string;
}

function generateSessionToken(): string {
  return `${crypto.randomUUID()}-${crypto.randomUUID()}`;
}

export const onRequestPost: PagesFunction = async (context) => {
  const { request, env } = context;

  let body: AuthBody;
  try {
    body = (await request.json()) as AuthBody;
  } catch {
    return jsonResponse({ error: 'Format permintaan tidak valid.' }, 400);
  }

  await ensureBaseTables(env.DB);
  const action = typeof body.action === 'string' ? body.action : '';
  const now = new Date().toISOString();

  if (action === 'register') {
    const username = normalizeUsername(body.username);
    const displayName = sanitizeDisplayName(body.display_name) || username;
    const password = typeof body.password === 'string' ? body.password : '';
    const avatarId = sanitizeAvatarId(body.avatar_id);

    if (!isValidUsername(username)) {
      return jsonResponse(
        { error: 'Username harus 3–20 karakter huruf, angka, atau underscore.' },
        400
      );
    }
    if (password.length < 4) {
      return jsonResponse({ error: 'Password minimal 4 karakter.' }, 400);
    }

    const existing = await env.DB.prepare('SELECT id FROM users WHERE username = ? LIMIT 1')
      .bind(username)
      .first<{ id: string }>();
    if (existing) {
      return jsonResponse({ error: 'Username sudah digunakan, coba yang lain.' }, 409);
    }

    const userId = crypto.randomUUID();
    const passwordHash = await hashPassword(password);
    const token = generateSessionToken();

    await env.DB.batch([
      env.DB.prepare(
        `INSERT INTO users (
          id, username, display_name, password_hash, is_guest, avatar_id,
          points, matches, wins, landmarks_built, takeovers_done, created_at, updated_at
        ) VALUES (?, ?, ?, ?, 0, ?, 1000, 0, 0, 0, 0, ?, ?)`
      ).bind(userId, username, displayName, passwordHash, avatarId, now, now),
      env.DB.prepare(`INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)`).bind(
        token,
        userId,
        now
      ),
    ]);

    const user = await env.DB.prepare(
      `SELECT id, username, display_name, is_guest, avatar_id,
              points, matches, wins, landmarks_built, takeovers_done, created_at, updated_at
       FROM users WHERE id = ? LIMIT 1`
    )
      .bind(userId)
      .first<UserRow>();

    if (!user) {
      return jsonResponse({ error: 'Gagal membuat akun.' }, 500);
    }
    return jsonResponse({ token, user: toPublicUser(user) }, 201);
  }

  if (action === 'login') {
    const username = normalizeUsername(body.username);
    const password = typeof body.password === 'string' ? body.password : '';

    if (!username || !password) {
      return jsonResponse({ error: 'Username dan password wajib diisi.' }, 400);
    }

    const row = await env.DB.prepare(
      `SELECT id, username, display_name, password_hash, is_guest, avatar_id,
              points, matches, wins, landmarks_built, takeovers_done, created_at, updated_at
       FROM users WHERE username = ? LIMIT 1`
    )
      .bind(username)
      .first<UserRow>();

    if (!row || !row.password_hash) {
      return jsonResponse({ error: 'Username atau password salah.' }, 401);
    }

    const valid = await verifyPassword(password, row.password_hash);
    if (!valid) {
      return jsonResponse({ error: 'Username atau password salah.' }, 401);
    }

    // Create a brand new session token without removing tokens from other devices
    const token = generateSessionToken();
    await env.DB.prepare(`INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)`).bind(
      token,
      row.id,
      now
    ).run();

    return jsonResponse({ token, user: toPublicUser(row) }, 200);
  }

  if (action === 'guest') {
    const suffix = Math.floor(1000 + Math.random() * 9000);
    const uniquePart = crypto.randomUUID().replace(/-/g, '').slice(0, 6);
    const username = `guest_${uniquePart}`;
    const displayName = `Guest-${suffix}`;
    const avatarId = sanitizeAvatarId(body.avatar_id);
    const userId = crypto.randomUUID();
    const randomPassHash = await hashPassword(crypto.randomUUID());
    const token = generateSessionToken();

    await env.DB.batch([
      env.DB.prepare(
        `INSERT INTO users (
          id, username, display_name, password_hash, is_guest, avatar_id,
          points, matches, wins, landmarks_built, takeovers_done, created_at, updated_at
        ) VALUES (?, ?, ?, ?, 1, ?, 1000, 0, 0, 0, 0, ?, ?)`
      ).bind(userId, username, displayName, randomPassHash, avatarId, now, now),
      env.DB.prepare(`INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)`).bind(
        token,
        userId,
        now
      ),
    ]);

    const user = await env.DB.prepare(
      `SELECT id, username, display_name, is_guest, avatar_id,
              points, matches, wins, landmarks_built, takeovers_done, created_at, updated_at
       FROM users WHERE id = ? LIMIT 1`
    )
      .bind(userId)
      .first<UserRow>();

    if (!user) {
      return jsonResponse({ error: 'Gagal membuat akun tamu.' }, 500);
    }
    return jsonResponse({ token, user: toPublicUser(user) }, 201);
  }

  if (action === 'upgrade') {
    const session = await getAuthUser(request, env);
    if (!session) {
      return jsonResponse({ error: 'Sesi masuk berakhir, silakan login kembali.' }, 401);
    }
    if (!session.user.is_guest) {
      return jsonResponse({ error: 'Akun ini sudah permanen.' }, 400);
    }

    const username = normalizeUsername(body.username);
    const displayName = sanitizeDisplayName(body.display_name) || session.user.display_name;
    const password = typeof body.password === 'string' ? body.password : '';
    const avatarId = body.avatar_id ? sanitizeAvatarId(body.avatar_id) : session.user.avatar_id;

    if (!isValidUsername(username)) {
      return jsonResponse(
        { error: 'Username harus 3–20 karakter huruf, angka, atau underscore.' },
        400
      );
    }
    if (password.length < 4) {
      return jsonResponse({ error: 'Password minimal 4 karakter.' }, 400);
    }

    const taken = await env.DB.prepare(
      'SELECT id FROM users WHERE username = ? AND id != ? LIMIT 1'
    )
      .bind(username, session.user.id)
      .first<{ id: string }>();
    if (taken) {
      return jsonResponse({ error: 'Username sudah digunakan, coba yang lain.' }, 409);
    }

    const passwordHash = await hashPassword(password);
    await env.DB.prepare(
      `UPDATE users
       SET username = ?, display_name = ?, password_hash = ?, is_guest = 0, avatar_id = ?, updated_at = ?
       WHERE id = ?`
    )
      .bind(username, displayName, passwordHash, avatarId, now, session.user.id)
      .run();

    const updated = await env.DB.prepare(
      `SELECT id, username, display_name, is_guest, avatar_id,
              points, matches, wins, landmarks_built, takeovers_done, created_at, updated_at
       FROM users WHERE id = ? LIMIT 1`
    )
      .bind(session.user.id)
      .first<UserRow>();

    if (!updated) {
      return jsonResponse({ error: 'Gagal memperbarui akun.' }, 500);
    }
    return jsonResponse({ user: toPublicUser(updated) }, 200);
  }

  if (action === 'logout') {
    const session = await getAuthUser(request, env);
    if (session) {
      await env.DB.prepare(`DELETE FROM sessions WHERE token = ?`).bind(session.token).run();
    }
    return jsonResponse({ ok: true }, 200);
  }

  return jsonResponse({ error: 'Aksi tidak dikenali.' }, 400);
};
