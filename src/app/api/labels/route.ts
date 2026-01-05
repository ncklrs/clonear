import { NextRequest, NextResponse } from 'next/server';
import { getDb, generateId } from '@/lib/db';

export async function GET() {
  const db = getDb();
  const labels = db.prepare('SELECT * FROM labels').all();
  return NextResponse.json(labels);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, color, team_id } = body;

    if (!name || !color) {
      return NextResponse.json(
        { error: 'Name and color are required' },
        { status: 400 }
      );
    }

    const db = getDb();
    const id = generateId();

    db.prepare(
      `INSERT INTO labels (id, name, color, team_id) VALUES (?, ?, ?, ?)`
    ).run(id, name, color, team_id || null);

    const label = db.prepare('SELECT * FROM labels WHERE id = ?').get(id);

    return NextResponse.json(label, { status: 201 });
  } catch (error) {
    console.error('Error creating label:', error);
    return NextResponse.json(
      { error: 'Failed to create label' },
      { status: 500 }
    );
  }
}
