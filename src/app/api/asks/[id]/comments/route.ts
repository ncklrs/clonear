import { NextRequest, NextResponse } from 'next/server';
import { getDb, generateId } from '@/lib/db';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const db = getDb();
  const { id } = await params;

  const comments = db.prepare(`
    SELECT ac.*, u.name as user_name, u.email as user_email, u.avatar as user_avatar
    FROM ask_comments ac
    LEFT JOIN users u ON ac.user_id = u.id
    WHERE ac.ask_id = ?
    ORDER BY ac.created_at ASC
  `).all(id);

  return NextResponse.json(comments);
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const db = getDb();
  const { id } = await params;
  const body = await request.json();
  const now = new Date().toISOString();

  const commentId = generateId();

  db.prepare(`
    INSERT INTO ask_comments (id, ask_id, user_id, body, is_external, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    commentId,
    id,
    body.user_id || null,
    body.body,
    body.is_external ? 1 : 0,
    now
  );

  const created = db.prepare(`
    SELECT ac.*, u.name as user_name, u.email as user_email, u.avatar as user_avatar
    FROM ask_comments ac
    LEFT JOIN users u ON ac.user_id = u.id
    WHERE ac.id = ?
  `).get(commentId);

  return NextResponse.json(created);
}
