import { NextRequest, NextResponse } from 'next/server';
import { getDb, generateId } from '@/lib/db';

export async function GET() {
  const db = getDb();
  const teams = db.prepare(`
    SELECT
      t.*,
      COUNT(tm.user_id) as member_count
    FROM teams t
    LEFT JOIN team_members tm ON t.id = tm.team_id
    GROUP BY t.id
    ORDER BY t.created_at ASC
  `).all();
  return NextResponse.json(teams);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, key, color, icon } = body;

    if (!name || !key || !color) {
      return NextResponse.json(
        { error: 'Name, key, and color are required' },
        { status: 400 }
      );
    }

    const db = getDb();
    const id = generateId();

    // Check if key already exists
    const existingTeam = db.prepare('SELECT id FROM teams WHERE key = ?').get(key);
    if (existingTeam) {
      return NextResponse.json(
        { error: 'A team with this key already exists' },
        { status: 400 }
      );
    }

    db.prepare(`
      INSERT INTO teams (id, name, key, icon, color)
      VALUES (?, ?, ?, ?, ?)
    `).run(id, name, key.toUpperCase(), icon || null, color);

    // Initialize issue counter for the team
    db.prepare(`
      INSERT INTO issue_counters (team_id, counter)
      VALUES (?, 0)
    `).run(id);

    const team = db.prepare('SELECT * FROM teams WHERE id = ?').get(id);
    return NextResponse.json(team, { status: 201 });
  } catch (error) {
    console.error('Error creating team:', error);
    return NextResponse.json(
      { error: 'Failed to create team' },
      { status: 500 }
    );
  }
}
