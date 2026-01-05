import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

interface UserWithTeams {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  settings: string;
  created_at: string;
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
  const db = getDb();

  const user = db.prepare(`
    SELECT id, name, email, avatar, settings, created_at
    FROM users
    WHERE id = ?
  `).get(id) as Omit<UserWithTeams, 'teams'> | undefined;

  if (!user) {
    return NextResponse.json(
      { error: 'User not found' },
      { status: 404 }
    );
  }

  // Get teams the user belongs to
  const teams = db.prepare(`
    SELECT
      t.id,
      t.name,
      t.key,
      t.color,
      tm.role
    FROM team_members tm
    JOIN teams t ON tm.team_id = t.id
    WHERE tm.user_id = ?
    ORDER BY t.name ASC
  `).all(id) as UserWithTeams['teams'];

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

    const db = getDb();

    const existingUser = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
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
      const userWithEmail = db.prepare('SELECT id FROM users WHERE email = ? AND id != ?').get(email, id);
      if (userWithEmail) {
        return NextResponse.json(
          { error: 'A user with this email already exists' },
          { status: 400 }
        );
      }
    }

    const updates: string[] = [];
    const values: (string | null)[] = [];

    if (name !== undefined) {
      updates.push('name = ?');
      values.push(name);
    }
    if (email !== undefined) {
      updates.push('email = ?');
      values.push(email);
    }
    if (avatar !== undefined) {
      updates.push('avatar = ?');
      values.push(avatar);
    }
    if (settings !== undefined) {
      updates.push('settings = ?');
      values.push(typeof settings === 'string' ? settings : JSON.stringify(settings));
    }

    if (updates.length === 0) {
      return NextResponse.json(
        { error: 'No fields to update' },
        { status: 400 }
      );
    }

    values.push(id);
    db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...values);

    const user = db.prepare(`
      SELECT id, name, email, avatar, settings, created_at
      FROM users
      WHERE id = ?
    `).get(id) as Omit<UserWithTeams, 'teams'>;

    // Get teams the user belongs to
    const teams = db.prepare(`
      SELECT
        t.id,
        t.name,
        t.key,
        t.color,
        tm.role
      FROM team_members tm
      JOIN teams t ON tm.team_id = t.id
      WHERE tm.user_id = ?
      ORDER BY t.name ASC
    `).all(id) as UserWithTeams['teams'];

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
  } catch (error) {
    console.error('Error updating user:', error);
    return NextResponse.json(
      { error: 'Failed to update user' },
      { status: 500 }
    );
  }
}
