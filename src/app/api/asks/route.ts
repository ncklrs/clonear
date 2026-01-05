import { NextRequest, NextResponse } from 'next/server';
import { db, generateId } from '@/lib/db';
import { eq, and, inArray, desc } from 'drizzle-orm';
import * as schema from '@/lib/db/schema';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  const teamId = searchParams.get('team_id');
  const status = searchParams.get('status');
  const source = searchParams.get('source');
  const priority = searchParams.get('priority');

  // Build conditions array
  const conditions = [];

  if (teamId) {
    conditions.push(eq(schema.asks.team_id, teamId));
  }

  if (status) {
    const statuses = status.split(',');
    if (statuses.length === 1) {
      conditions.push(eq(schema.asks.status, statuses[0]));
    } else {
      conditions.push(inArray(schema.asks.status, statuses));
    }
  }

  if (source) {
    conditions.push(eq(schema.asks.source, source));
  }

  if (priority) {
    const priorities = priority.split(',');
    if (priorities.length === 1) {
      conditions.push(eq(schema.asks.priority, priorities[0]));
    } else {
      conditions.push(inArray(schema.asks.priority, priorities));
    }
  }

  const asks = await db
    .select()
    .from(schema.asks)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(schema.asks.created_at));

  return NextResponse.json(asks);
}

export async function POST(request: NextRequest) {
  const body = await request.json();

  const id = generateId();

  const [created] = await db
    .insert(schema.asks)
    .values({
      id,
      team_id: body.team_id || 'team-1',
      title: body.title,
      description: body.description || null,
      source: body.source || 'form',
      source_id: body.source_id || null,
      requester_name: body.requester_name,
      requester_email: body.requester_email || null,
      status: body.status || 'pending',
      priority: body.priority || 'none',
    })
    .returning();

  return NextResponse.json(created);
}
