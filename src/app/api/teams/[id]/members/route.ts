import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { eq, and, asc, sql } from 'drizzle-orm';
import * as schema from '@/lib/db/schema';

interface TeamMember {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  role: string;
  created_at: Date | null;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const team = await db.query.teams.findFirst({
    where: eq(schema.teams.id, id),
    columns: { id: true },
  });

  if (!team) {
    return NextResponse.json(
      { error: 'Team not found' },
      { status: 404 }
    );
  }

  const members = await db
    .select({
      id: schema.users.id,
      name: schema.users.name,
      email: schema.users.email,
      avatar: schema.users.avatar,
      role: schema.teamMembers.role,
      created_at: schema.teamMembers.created_at,
    })
    .from(schema.teamMembers)
    .innerJoin(schema.users, eq(schema.teamMembers.user_id, schema.users.id))
    .where(eq(schema.teamMembers.team_id, id))
    .orderBy(
      sql`CASE ${schema.teamMembers.role}
        WHEN 'owner' THEN 1
        WHEN 'admin' THEN 2
        ELSE 3
      END`,
      asc(schema.teamMembers.created_at)
    );

  return NextResponse.json(members);
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: teamId } = await params;
    const body = await request.json();
    const { userId, role = 'member' } = body;

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      );
    }

    if (!['owner', 'admin', 'member'].includes(role)) {
      return NextResponse.json(
        { error: 'Invalid role. Must be owner, admin, or member' },
        { status: 400 }
      );
    }

    // Check if team exists
    const team = await db.query.teams.findFirst({
      where: eq(schema.teams.id, teamId),
      columns: { id: true },
    });

    if (!team) {
      return NextResponse.json(
        { error: 'Team not found' },
        { status: 404 }
      );
    }

    // Check if user exists
    const user = await db.query.users.findFirst({
      where: eq(schema.users.id, userId),
      columns: { id: true },
    });

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Check if user is already a member
    const existingMember = await db.query.teamMembers.findFirst({
      where: and(
        eq(schema.teamMembers.team_id, teamId),
        eq(schema.teamMembers.user_id, userId)
      ),
    });

    if (existingMember) {
      return NextResponse.json(
        { error: 'User is already a member of this team' },
        { status: 400 }
      );
    }

    await db.insert(schema.teamMembers).values({
      team_id: teamId,
      user_id: userId,
      role,
    });

    const [member] = await db
      .select({
        id: schema.users.id,
        name: schema.users.name,
        email: schema.users.email,
        avatar: schema.users.avatar,
        role: schema.teamMembers.role,
        created_at: schema.teamMembers.created_at,
      })
      .from(schema.teamMembers)
      .innerJoin(schema.users, eq(schema.teamMembers.user_id, schema.users.id))
      .where(
        and(
          eq(schema.teamMembers.team_id, teamId),
          eq(schema.teamMembers.user_id, userId)
        )
      );

    return NextResponse.json(member, { status: 201 });
  } catch (error) {
    console.error('Error adding team member:', error);
    return NextResponse.json(
      { error: 'Failed to add team member' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: teamId } = await params;
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required as query parameter' },
        { status: 400 }
      );
    }

    // Check if team exists
    const team = await db.query.teams.findFirst({
      where: eq(schema.teams.id, teamId),
      columns: { id: true },
    });

    if (!team) {
      return NextResponse.json(
        { error: 'Team not found' },
        { status: 404 }
      );
    }

    // Check if membership exists
    const membership = await db.query.teamMembers.findFirst({
      where: and(
        eq(schema.teamMembers.team_id, teamId),
        eq(schema.teamMembers.user_id, userId)
      ),
    });

    if (!membership) {
      return NextResponse.json(
        { error: 'User is not a member of this team' },
        { status: 404 }
      );
    }

    await db
      .delete(schema.teamMembers)
      .where(
        and(
          eq(schema.teamMembers.team_id, teamId),
          eq(schema.teamMembers.user_id, userId)
        )
      );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error removing team member:', error);
    return NextResponse.json(
      { error: 'Failed to remove team member' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: teamId } = await params;
    const body = await request.json();
    const { userId, role } = body;

    if (!userId || !role) {
      return NextResponse.json(
        { error: 'User ID and role are required' },
        { status: 400 }
      );
    }

    if (!['owner', 'admin', 'member'].includes(role)) {
      return NextResponse.json(
        { error: 'Invalid role. Must be owner, admin, or member' },
        { status: 400 }
      );
    }

    // Check if team exists
    const team = await db.query.teams.findFirst({
      where: eq(schema.teams.id, teamId),
      columns: { id: true },
    });

    if (!team) {
      return NextResponse.json(
        { error: 'Team not found' },
        { status: 404 }
      );
    }

    // Check if membership exists
    const membership = await db.query.teamMembers.findFirst({
      where: and(
        eq(schema.teamMembers.team_id, teamId),
        eq(schema.teamMembers.user_id, userId)
      ),
    });

    if (!membership) {
      return NextResponse.json(
        { error: 'User is not a member of this team' },
        { status: 404 }
      );
    }

    await db
      .update(schema.teamMembers)
      .set({ role })
      .where(
        and(
          eq(schema.teamMembers.team_id, teamId),
          eq(schema.teamMembers.user_id, userId)
        )
      );

    const [member] = await db
      .select({
        id: schema.users.id,
        name: schema.users.name,
        email: schema.users.email,
        avatar: schema.users.avatar,
        role: schema.teamMembers.role,
        created_at: schema.teamMembers.created_at,
      })
      .from(schema.teamMembers)
      .innerJoin(schema.users, eq(schema.teamMembers.user_id, schema.users.id))
      .where(
        and(
          eq(schema.teamMembers.team_id, teamId),
          eq(schema.teamMembers.user_id, userId)
        )
      );

    return NextResponse.json(member);
  } catch (error) {
    console.error('Error updating team member:', error);
    return NextResponse.json(
      { error: 'Failed to update team member' },
      { status: 500 }
    );
  }
}
