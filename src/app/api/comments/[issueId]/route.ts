import { NextRequest, NextResponse } from 'next/server';
import { getDb, generateId } from '@/lib/db';

interface CommentRow {
  id: string;
  issue_id: string;
  user_id: string | null;
  parent_id: string | null;
  body: string;
  created_at: string;
  updated_at: string;
  user_name: string | null;
  user_avatar: string | null;
  reply_count: number;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ issueId: string }> }
) {
  const { issueId } = await params;
  const db = getDb();

  // Fetch all comments with reply counts
  const comments = db
    .prepare(
      `SELECT c.*, u.name as user_name, u.avatar as user_avatar,
              (SELECT COUNT(*) FROM comments r WHERE r.parent_id = c.id) as reply_count
       FROM comments c
       LEFT JOIN users u ON c.user_id = u.id
       WHERE c.issue_id = ?
       ORDER BY c.created_at ASC`
    )
    .all(issueId) as CommentRow[];

  return NextResponse.json(comments);
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ issueId: string }> }
) {
  const { issueId } = await params;
  const body = await request.json();
  const db = getDb();

  const id = generateId();
  const now = new Date().toISOString();

  // Default to first user if no userId provided (in a real app, this would come from the session)
  const defaultUser = db.prepare('SELECT id FROM users LIMIT 1').get() as { id: string } | undefined;
  const userId = body.userId || defaultUser?.id;
  const parentId = body.parentId || null;

  db.prepare(
    `INSERT INTO comments (id, issue_id, user_id, parent_id, body, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(id, issueId, userId, parentId, body.body, now, now);

  const comment = db
    .prepare(
      `SELECT c.*, u.name as user_name, u.avatar as user_avatar,
              0 as reply_count
       FROM comments c
       LEFT JOIN users u ON c.user_id = u.id
       WHERE c.id = ?`
    )
    .get(id);

  // Update issue's updated_at timestamp
  db.prepare('UPDATE issues SET updated_at = ? WHERE id = ?').run(now, issueId);

  return NextResponse.json(comment, { status: 201 });
}
