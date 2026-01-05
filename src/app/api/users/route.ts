import { NextRequest, NextResponse } from 'next/server';
import { db, generateId } from '@/lib/db';
import { eq, and } from 'drizzle-orm';
import * as schema from '@/lib/db/schema';

export async function GET() {
  const users = await db
    .select({
      id: schema.users.id,
      name: schema.users.name,
      email: schema.users.email,
      avatar: schema.users.avatar,
    })
    .from(schema.users);

  return NextResponse.json(users);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, email, teamId, role } = body;

    if (!name || !email) {
      return NextResponse.json(
        { error: 'Name and email are required' },
        { status: 400 }
      );
    }

    // Check if user with email already exists
    const existingUser = await db.query.users.findFirst({
      where: eq(schema.users.email, email),
      columns: { id: true },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: 'A user with this email already exists' },
        { status: 400 }
      );
    }

    // Generate a new user ID
    const userId = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

    // Create the user
    const [user] = await db
      .insert(schema.users)
      .values({
        id: userId,
        name,
        email,
        avatar: null,
        settings: '{}',
        created_at: new Date(),
      })
      .returning({
        id: schema.users.id,
        name: schema.users.name,
        email: schema.users.email,
        avatar: schema.users.avatar,
        created_at: schema.users.created_at,
      });

    // If teamId is provided, add user to the team
    if (teamId) {
      // Verify team exists
      const team = await db.query.teams.findFirst({
        where: eq(schema.teams.id, teamId),
        columns: { id: true },
      });

      if (team) {
        // Check if membership already exists
        const existingMembership = await db.query.teamMembers.findFirst({
          where: and(
            eq(schema.teamMembers.team_id, teamId),
            eq(schema.teamMembers.user_id, userId)
          ),
        });

        if (!existingMembership) {
          await db.insert(schema.teamMembers).values({
            team_id: teamId,
            user_id: userId,
            role: role || 'member',
          });
        }
      }
    }

    return NextResponse.json(user, { status: 201 });
  } catch (error) {
    console.error('Error creating user:', error);
    return NextResponse.json(
      { error: 'Failed to create user' },
      { status: 500 }
    );
  }
}
