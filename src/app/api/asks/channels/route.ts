import { NextRequest, NextResponse } from 'next/server';
import { db, generateId } from '@/lib/db';
import { eq, and, desc } from 'drizzle-orm';
import * as schema from '@/lib/db/schema';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  const teamId = searchParams.get('team_id');
  const type = searchParams.get('type');

  // Build conditions array
  const conditions = [];

  if (teamId) {
    conditions.push(eq(schema.askChannels.team_id, teamId));
  }

  if (type) {
    conditions.push(eq(schema.askChannels.type, type));
  }

  const channels = await db
    .select()
    .from(schema.askChannels)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(schema.askChannels.created_at));

  return NextResponse.json(channels);
}

export async function POST(request: NextRequest) {
  const body = await request.json();

  const id = generateId();

  const [created] = await db
    .insert(schema.askChannels)
    .values({
      id,
      team_id: body.team_id || 'team-1',
      name: body.name,
      type: body.type,
      channel_id: body.channel_id || null,
      auto_create: !!body.auto_create,
      template: body.template || null,
    })
    .returning();

  return NextResponse.json(created);
}
