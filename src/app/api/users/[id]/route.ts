import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { eq, asc } from 'drizzle-orm';
import * as schema from '@/lib/db/schema';

interface UserWithTeams {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  settings: string | null;
  created_at: Date | null;
  teams: Array<{
    id: string;
    name: string;
    key: string;
    color: string;
    role: string;
  }>;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const user = await db.query.users.findFirst({
    where: eq(schema.users.id, id),
    columns: {
      id: true,
      name: true,
      email: true,
      avatar: true,
      settings: true,
      created_at: true,
    },
  });

  if (!user) {
    return NextResponse.json(
      { error: 'User not found' },
      { status: 404 }
    );
  }

  // Get teams the user belongs to
  const teams = await db
    .select({
      id: schema.teams.id,
      name: schema.teams.name,
      key: schema.teams.key,
      color: schema.teams.color,
      role: schema.teamMembers.role,
    })
    .from(schema.teamMembers)
    .innerJoin(schema.teams, eq(schema.teamMembers.team_id, schema.teams.id))
    .where(eq(schema.teamMembers.user_id, id))
    .orderBy(asc(schema.teams.name));

  // Parse settings JSON
  let parsedSettings = {};
  try {
    parsedSettings = JSON.parse(user.settings || '{}');
  } catch {
    parsedSettings = {};
  }

  return NextResponse.json({
    ...user,
    settings: parsedSettings,
    teams,
  });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { name, email, avatar, settings, currentPassword, newPassword } = body;

    const existingUser = await db.query.users.findFirst({
      where: eq(schema.users.id, id),
    });

    if (!existingUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Handle password change request
    // Note: In a production environment, you would:
    // 1. Hash passwords with bcrypt
    // 2. Store the hashed password in the database
    // 3. Compare the current password hash with the stored hash
    // For this demo, we just return success
    if (currentPassword !== undefined && newPassword !== undefined) {
      // In a real implementation:
      // const isValid = await bcrypt.compare(currentPassword, existingUser.password_hash);
      // if (!isValid) {
      //   return NextResponse.json({ error: 'Current password is incorrect' }, { status: 400 });
      // }
      // const hashedPassword = await bcrypt.hash(newPassword, 10);
      // db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashedPassword, id);

      // For demo: just return success
      return NextResponse.json({
        success: true,
        message: 'Password changed successfully (demo mode - no actual password stored)'
      });
    }

    // If email is being changed, check for uniqueness
    if (email) {
      const userWithEmail = await db.query.users.findFirst({
        where: eq(schema.users.email, email),
        columns: { id: true },
      });

      if (userWithEmail && userWithEmail.id !== id) {
        return NextResponse.json(
          { error: 'A user with this email already exists' },
          { status: 400 }
        );
      }
    }

    const updates: Partial<typeof schema.users.$inferInsert> = {};

    if (name !== undefined) {
      updates.name = name;
    }
    if (email !== undefined) {
      updates.email = email;
    }
    if (avatar !== undefined) {
      updates.avatar = avatar;
    }
    if (settings !== undefined) {
      updates.settings = typeof settings === 'string' ? settings : JSON.stringify(settings);
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: 'No fields to update' },
        { status: 400 }
      );
    }

    const [updatedUser] = await db
      .update(schema.users)
      .set(updates)
      .where(eq(schema.users.id, id))
      .returning({
        id: schema.users.id,
        name: schema.users.name,
        email: schema.users.email,
        avatar: schema.users.avatar,
        settings: schema.users.settings,
        created_at: schema.users.created_at,
      });

    // Get teams the user belongs to
    const teams = await db
      .select({
        id: schema.teams.id,
        name: schema.teams.name,
        key: schema.teams.key,
        color: schema.teams.color,
        role: schema.teamMembers.role,
      })
      .from(schema.teamMembers)
      .innerJoin(schema.teams, eq(schema.teamMembers.team_id, schema.teams.id))
      .where(eq(schema.teamMembers.user_id, id))
      .orderBy(asc(schema.teams.name));

    // Parse settings JSON
    let parsedSettings = {};
    try {
      parsedSettings = JSON.parse(updatedUser.settings || '{}');
    } catch {
      parsedSettings = {};
    }

    return NextResponse.json({
      ...updatedUser,
      settings: parsedSettings,
      teams,
    });
  } catch (error) {
    console.error('Error updating user:', error);
    return NextResponse.json(
      { error: 'Failed to update user' },
      { status: 500 }
    );
  }
}
