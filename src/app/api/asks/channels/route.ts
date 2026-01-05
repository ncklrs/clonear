import { NextRequest, NextResponse } from 'next/server';
import { getDb, generateId } from '@/lib/db';

export async function GET(request: NextRequest) {
  const db = getDb();
  const searchParams = request.nextUrl.searchParams;

  let query = `SELECT * FROM ask_channels WHERE 1=1`;
  const params: unknown[] = [];

  const teamId = searchParams.get('team_id');
  if (teamId) {
    query += ` AND team_id = ?`;
    params.push(teamId);
  }

  const type = searchParams.get('type');
  if (type) {
    query += ` AND type = ?`;
    params.push(type);
  }

  query += ` ORDER BY created_at DESC`;

  const channels = db.prepare(query).all(...params);
  return NextResponse.json(channels);
}

export async function POST(request: NextRequest) {
  const db = getDb();
  const body = await request.json();

  const id = generateId();
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO ask_channels (id, team_id, name, type, channel_id, auto_create, template, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    body.team_id || 'team-1',
    body.name,
    body.type,
    body.channel_id || null,
    body.auto_create ? 1 : 0,
    body.template || null,
    now
  );

  const created = db.prepare('SELECT * FROM ask_channels WHERE id = ?').get(id);
  return NextResponse.json(created);
}
