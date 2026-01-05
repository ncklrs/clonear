import { NextRequest, NextResponse } from 'next/server';
import { db, generateId } from '@/lib/db';
import { eq, sql, asc } from 'drizzle-orm';
import * as schema from '@/lib/db/schema';

export async function GET() {
  const teams = await db
    .select({
      id: schema.teams.id,
      name: schema.teams.name,
      key: schema.teams.key,
      icon: schema.teams.icon,
      color: schema.teams.color,
      created_at: schema.teams.created_at,
      member_count: sql<number>`COUNT(${schema.teamMembers.user_id})`,
    })
    .from(schema.teams)
    .leftJoin(schema.teamMembers, eq(schema.teams.id, schema.teamMembers.team_id))
    .groupBy(schema.teams.id)
    .orderBy(asc(schema.teams.created_at));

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

    const id = generateId();

    // Check if key already exists
    const existingTeam = await db.query.teams.findFirst({
      where: eq(schema.teams.key, key),
      columns: { id: true },
    });

    if (existingTeam) {
      return NextResponse.json(
        { error: 'A team with this key already exists' },
        { status: 400 }
      );
    }

    const [team] = await db
      .insert(schema.teams)
      .values({
        id,
        name,
        key: key.toUpperCase(),
        icon: icon || null,
        color,
      })
      .returning();

    // Initialize issue counter for the team
    await db.insert(schema.issueCounters).values({
      team_id: id,
      counter: 0,
    });

    return NextResponse.json(team, { status: 201 });
  } catch (error) {
    console.error('Error creating team:', error);
    return NextResponse.json(
      { error: 'Failed to create team' },
      { status: 500 }
    );
  }
}
