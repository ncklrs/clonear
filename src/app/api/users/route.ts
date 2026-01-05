import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET() {
  const db = getDb();
  const users = db.prepare('SELECT id, name, email, avatar FROM users').all();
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

    const db = getDb();

    // Check if user with email already exists
    const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existingUser) {
      return NextResponse.json(
        { error: 'A user with this email already exists' },
        { status: 400 }
      );
    }

    // Generate a new user ID
    const userId = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

    // Create the user
    db.prepare(`
      INSERT INTO users (id, name, email, avatar, settings, created_at)
      VALUES (?, ?, ?, NULL, '{}', datetime('now'))
    `).run(userId, name, email);

    // If teamId is provided, add user to the team
    if (teamId) {
      // Verify team exists
      const team = db.prepare('SELECT id FROM teams WHERE id = ?').get(teamId);
      if (team) {
        // Check if membership already exists
        const existingMembership = db.prepare(
          'SELECT id FROM team_members WHERE team_id = ? AND user_id = ?'
        ).get(teamId, userId);

        if (!existingMembership) {
          const membershipId = `tm_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
          db.prepare(`
            INSERT INTO team_members (id, team_id, user_id, role, created_at)
            VALUES (?, ?, ?, ?, datetime('now'))
          `).run(membershipId, teamId, userId, role || 'member');
        }
      }
    }

    // Get the created user
    const user = db.prepare(`
      SELECT id, name, email, avatar, created_at
      FROM users
      WHERE id = ?
    `).get(userId);

    return NextResponse.json(user, { status: 201 });
  } catch (error) {
    console.error('Error creating user:', error);
    return NextResponse.json(
      { error: 'Failed to create user' },
      { status: 500 }
    );
  }
}
