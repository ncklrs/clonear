import { NextRequest, NextResponse } from 'next/server';
import { getDb, generateId } from '@/lib/db';

export async function GET() {
  const db = getDb();

  const cycles = db
    .prepare(
      `SELECT c.*,
        (SELECT COUNT(*) FROM issues WHERE cycle_id = c.id) as issue_count,
        (SELECT COUNT(*) FROM issues WHERE cycle_id = c.id AND status = 'done') as completed_count
       FROM cycles c
       ORDER BY c.start_date DESC`
    )
    .all();

  return NextResponse.json(cycles);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const db = getDb();

  const id = generateId();
  const now = new Date().toISOString();

  // Default team_id to the first team
  const team = db.prepare('SELECT id FROM teams LIMIT 1').get() as { id: string } | undefined;
  const teamId = body.team_id || team?.id;

  db.prepare(
    `INSERT INTO cycles (id, name, description, start_date, end_date, status, team_id, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    body.name,
    body.description || null,
    body.start_date,
    body.end_date,
    body.status || 'upcoming',
    teamId,
    now,
    now
  );

  const cycle = db.prepare('SELECT * FROM cycles WHERE id = ?').get(id);
  return NextResponse.json(cycle, { status: 201 });
}
