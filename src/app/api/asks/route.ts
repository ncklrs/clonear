import { NextRequest, NextResponse } from 'next/server';
import { getDb, generateId } from '@/lib/db';

export async function GET(request: NextRequest) {
  const db = getDb();
  const searchParams = request.nextUrl.searchParams;

  let query = `SELECT * FROM asks WHERE 1=1`;
  const params: unknown[] = [];

  const teamId = searchParams.get('team_id');
  if (teamId) {
    query += ` AND team_id = ?`;
    params.push(teamId);
  }

  const status = searchParams.get('status');
  if (status) {
    const statuses = status.split(',');
    query += ` AND status IN (${statuses.map(() => '?').join(',')})`;
    params.push(...statuses);
  }

  const source = searchParams.get('source');
  if (source) {
    query += ` AND source = ?`;
    params.push(source);
  }

  const priority = searchParams.get('priority');
  if (priority) {
    const priorities = priority.split(',');
    query += ` AND priority IN (${priorities.map(() => '?').join(',')})`;
    params.push(...priorities);
  }

  query += ` ORDER BY created_at DESC`;

  const asks = db.prepare(query).all(...params);
  return NextResponse.json(asks);
}

export async function POST(request: NextRequest) {
  const db = getDb();
  const body = await request.json();

  const id = generateId();
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO asks (id, team_id, title, description, source, source_id, requester_name, requester_email, status, priority, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    body.team_id || 'team-1',
    body.title,
    body.description || null,
    body.source || 'form',
    body.source_id || null,
    body.requester_name,
    body.requester_email || null,
    body.status || 'pending',
    body.priority || 'none',
    now,
    now
  );

  const created = db.prepare('SELECT * FROM asks WHERE id = ?').get(id);
  return NextResponse.json(created);
}
