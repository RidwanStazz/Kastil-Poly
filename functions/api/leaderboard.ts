import { ensureBaseTables, jsonResponse, toPublicUser, type PagesFunction, type UserRow } from './_db';

export const onRequestGet: PagesFunction = async (context) => {
  await ensureBaseTables(context.env.DB);

  const result = await context.env.DB.prepare(
    `SELECT id, username, display_name, is_guest, avatar_id,
            points, matches, wins, landmarks_built, takeovers_done, created_at, updated_at
     FROM users
     ORDER BY points DESC, wins DESC
     LIMIT 20`
  ).all<UserRow>();

  const rows = Array.isArray(result.results) ? result.results : [];
  const leaderboard = rows.map((row) => toPublicUser(row));

  return jsonResponse({ leaderboard }, 200);
};
