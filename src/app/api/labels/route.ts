import { NextRequest, NextResponse } from 'next/server';
import { db, generateId } from '@/lib/db';
import * as schema from '@/lib/db/schema';

export async function GET() {
  const labels = await db.select().from(schema.labels);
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

    const id = generateId();

    const [label] = await db
      .insert(schema.labels)
      .values({
        id,
        name,
        color,
        team_id: team_id || null,
      })
      .returning();

    return NextResponse.json(label, { status: 201 });
  } catch (error) {
    console.error('Error creating label:', error);
    return NextResponse.json(
      { error: 'Failed to create label' },
      { status: 500 }
    );
  }
}
