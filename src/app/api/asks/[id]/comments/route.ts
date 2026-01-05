import { NextRequest, NextResponse } from 'next/server';
import { db, generateId } from '@/lib/db';
import { eq, asc } from 'drizzle-orm';
import * as schema from '@/lib/db/schema';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const comments = await db
    .select({
      id: schema.askComments.id,
      ask_id: schema.askComments.ask_id,
      user_id: schema.askComments.user_id,
      body: schema.askComments.body,
      is_external: schema.askComments.is_external,
      created_at: schema.askComments.created_at,
      user_name: schema.users.name,
      user_email: schema.users.email,
      user_avatar: schema.users.avatar,
    })
    .from(schema.askComments)
    .leftJoin(schema.users, eq(schema.askComments.user_id, schema.users.id))
    .where(eq(schema.askComments.ask_id, id))
    .orderBy(asc(schema.askComments.created_at));

  return NextResponse.json(comments);
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();

  const commentId = generateId();

  await db.insert(schema.askComments).values({
    id: commentId,
    ask_id: id,
    user_id: body.user_id || null,
    body: body.body,
    is_external: !!body.is_external,
  });

  const [created] = await db
    .select({
      id: schema.askComments.id,
      ask_id: schema.askComments.ask_id,
      user_id: schema.askComments.user_id,
      body: schema.askComments.body,
      is_external: schema.askComments.is_external,
      created_at: schema.askComments.created_at,
      user_name: schema.users.name,
      user_email: schema.users.email,
      user_avatar: schema.users.avatar,
    })
    .from(schema.askComments)
    .leftJoin(schema.users, eq(schema.askComments.user_id, schema.users.id))
    .where(eq(schema.askComments.id, commentId));

  return NextResponse.json(created);
}
