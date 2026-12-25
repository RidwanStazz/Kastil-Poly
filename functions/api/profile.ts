import {
  getAuthUser,
  jsonResponse,
  sanitizeAvatarId,
  sanitizeDisplayName,
  toPublicUser,
  type PagesFunction,
  type UserRow,
} from './_db';

interface ProfileActionBody {
  action?: string;
  display_name?: string;
  avatar_id?: string;
  won?: boolean;
  points_delta?: number;
  landmarks_built?: number;
  takeovers_done?: number;
}

export const onRequestGet: PagesFunction = async (context) => {
  const session = await getAuthUser(context.request, context.env);
  if (!session) {
    return jsonResponse({ error: 'Sesi masuk berakhir, silakan login kembali.' }, 401);
  }
  return jsonResponse({ user: session.user }, 200);
};

export const onRequestPost: PagesFunction = async (context) => {
  const session = await getAuthUser(context.request, context.env);
  if (!session) {
    return jsonResponse({ error: 'Sesi masuk berakhir, silakan login kembali.' }, 401);
  }

  let body: ProfileActionBody;
  try {
    body = (await context.request.json()) as ProfileActionBody;
  } catch {
    return jsonResponse({ error: 'Format permintaan tidak valid.' }, 400);
  }

  const now = new Date().toISOString();
  const action = typeof body.action === 'string' ? body.action : '';

  if (action === 'update_profile') {
    const displayName = sanitizeDisplayName(body.display_name) || session.user.display_name;
    const avatarId = sanitizeAvatarId(body.avatar_id ?? session.user.avatar_id);

    await context.env.DB.prepare(
      `UPDATE users SET display_name = ?, avatar_id = ?, updated_at = ? WHERE id = ?`
    )
      .bind(displayName, avatarId, now, session.user.id)
      .run();

    const updated = await context.env.DB.prepare(
      `SELECT id, username, display_name, is_guest, avatar_id,
              points, matches, wins, landmarks_built, takeovers_done, created_at, updated_at
       FROM users WHERE id = ? LIMIT 1`
    )
      .bind(session.user.id)
      .first<UserRow>();

    if (!updated) return jsonResponse({ error: 'Profil tidak ditemukan.' }, 404);
    return jsonResponse({ user: toPublicUser(updated) }, 200);
  }

  if (action === 'record_match') {
    const won = body.won ? 1 : 0;
    // Clamp untrusted client stat deltas to safe bounds
    const rawDelta = Number(body.points_delta ?? (won ? 35 : -15));
    const safeDelta = Number.isFinite(rawDelta)
      ? Math.max(-50, Math.min(60, Math.round(rawDelta)))
      : won
        ? 35
        : -15;
    const rawLandmarks = Number(body.landmarks_built ?? 0);
    const safeLandmarks = Number.isFinite(rawLandmarks)
      ? Math.max(0, Math.min(18, Math.round(rawLandmarks)))
      : 0;
    const rawTakeovers = Number(body.takeovers_done ?? 0);
    const safeTakeovers = Number.isFinite(rawTakeovers)
      ? Math.max(0, Math.min(40, Math.round(rawTakeovers)))
      : 0;

    await context.env.DB.prepare(
      `UPDATE users
       SET matches = matches + 1,
           wins = wins + ?,
           landmarks_built = landmarks_built + ?,
           takeovers_done = takeovers_done + ?,
           points = MAX(500, points + ?),
           updated_at = ?
       WHERE id = ?`
    )
      .bind(won, safeLandmarks, safeTakeovers, safeDelta, now, session.user.id)
      .run();

    const updated = await context.env.DB.prepare(
      `SELECT id, username, display_name, is_guest, avatar_id,
              points, matches, wins, landmarks_built, takeovers_done, created_at, updated_at
       FROM users WHERE id = ? LIMIT 1`
    )
      .bind(session.user.id)
      .first<UserRow>();

    if (!updated) return jsonResponse({ error: 'Profil tidak ditemukan.' }, 404);
    return jsonResponse({ user: toPublicUser(updated) }, 200);
  }

  return jsonResponse({ error: 'Aksi tidak dikenali.' }, 400);
};
