import { NextRequest, NextResponse } from 'next/server';
import { db, generateId } from '@/lib/db';
import { eq, desc, sql } from 'drizzle-orm';
import * as schema from '@/lib/db/schema';

export async function GET() {
  const cycles = await db
    .select({
      id: schema.cycles.id,
      name: schema.cycles.name,
      description: schema.cycles.description,
      start_date: schema.cycles.start_date,
      end_date: schema.cycles.end_date,
      status: schema.cycles.status,
      team_id: schema.cycles.team_id,
      created_at: schema.cycles.created_at,
      updated_at: schema.cycles.updated_at,
      issue_count: sql<number>`(SELECT COUNT(*) FROM issues WHERE cycle_id = ${schema.cycles.id})`,
      completed_count: sql<number>`(SELECT COUNT(*) FROM issues WHERE cycle_id = ${schema.cycles.id} AND status = 'done')`,
    })
    .from(schema.cycles)
    .orderBy(desc(schema.cycles.start_date));

  return NextResponse.json(cycles);
}

export async function POST(request: NextRequest) {
  const body = await request.json();

  const id = generateId();
  const now = new Date();

  // Default team_id to the first team
  const team = await db.query.teams.findFirst({
    columns: { id: true }
  });
  const teamId = body.team_id || team?.id;

  await db.insert(schema.cycles).values({
    id,
    name: body.name,
    description: body.description || null,
    start_date: body.start_date,
    end_date: body.end_date,
    status: body.status || 'upcoming',
    team_id: teamId,
    created_at: now,
    updated_at: now,
  });

  const [cycle] = await db
    .select()
    .from(schema.cycles)
    .where(eq(schema.cycles.id, id));

  return NextResponse.json(cycle, { status: 201 });
}
