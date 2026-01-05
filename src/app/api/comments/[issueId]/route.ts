import { NextRequest, NextResponse } from 'next/server';
import { db, generateId } from '@/lib/db';
import { eq, sql } from 'drizzle-orm';
import * as schema from '@/lib/db/schema';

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
  reply_count: string;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ issueId: string }> }
) {
  const { issueId } = await params;

  // Fetch all comments with reply counts
  const comments = await db.execute(sql`
    SELECT c.*, u.name as user_name, u.avatar as user_avatar,
           (SELECT COUNT(*) FROM comments r WHERE r.parent_id = c.id) as reply_count
    FROM comments c
    LEFT JOIN users u ON c.user_id = u.id
    WHERE c.issue_id = ${issueId}
    ORDER BY c.created_at ASC
  `);

  return NextResponse.json(comments as unknown as CommentRow[]);
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ issueId: string }> }
) {
  const { issueId } = await params;
  const body = await request.json();

  const id = generateId();
  const now = new Date();

  // Default to first user if no userId provided (in a real app, this would come from the session)
  const defaultUser = await db.query.users.findFirst({
    columns: { id: true },
  });
  const userId = body.userId || defaultUser?.id;
  const parentId = body.parentId || null;

  await db.insert(schema.comments).values({
    id,
    issue_id: issueId,
    user_id: userId,
    parent_id: parentId,
    body: body.body,
    created_at: now,
    updated_at: now,
  });

  const comment = await db.execute(sql`
    SELECT c.*, u.name as user_name, u.avatar as user_avatar,
           0 as reply_count
    FROM comments c
    LEFT JOIN users u ON c.user_id = u.id
    WHERE c.id = ${id}
  `);

  // Update issue's updated_at timestamp
  await db
    .update(schema.issues)
    .set({ updated_at: now })
    .where(eq(schema.issues.id, issueId));

  return NextResponse.json((comment as unknown as CommentRow[])[0], { status: 201 });
}
