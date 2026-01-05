import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { eq, asc, sql } from 'drizzle-orm';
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
  });

  if (!team) {
    return NextResponse.json(
      { error: 'Team not found' },
      { status: 404 }
    );
  }

  // Get team members with their details using a custom sort for role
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

  return NextResponse.json({ ...team, members });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { name, key, color, icon } = body;

    const existingTeam = await db.query.teams.findFirst({
      where: eq(schema.teams.id, id),
    });

    if (!existingTeam) {
      return NextResponse.json(
        { error: 'Team not found' },
        { status: 404 }
      );
    }

    // If key is being changed, check for uniqueness
    if (key) {
      const teamWithKey = await db.query.teams.findFirst({
        where: eq(schema.teams.key, key),
        columns: { id: true },
      });

      if (teamWithKey && teamWithKey.id !== id) {
        return NextResponse.json(
          { error: 'A team with this key already exists' },
          { status: 400 }
        );
      }
    }

    const updates: Partial<typeof schema.teams.$inferInsert> = {};

    if (name !== undefined) {
      updates.name = name;
    }
    if (key !== undefined) {
      updates.key = key.toUpperCase();
    }
    if (color !== undefined) {
      updates.color = color;
    }
    if (icon !== undefined) {
      updates.icon = icon;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: 'No fields to update' },
        { status: 400 }
      );
    }

    const [team] = await db
      .update(schema.teams)
      .set(updates)
      .where(eq(schema.teams.id, id))
      .returning();

    return NextResponse.json(team);
  } catch (error) {
    console.error('Error updating team:', error);
    return NextResponse.json(
      { error: 'Failed to update team' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const existingTeam = await db.query.teams.findFirst({
      where: eq(schema.teams.id, id),
    });

    if (!existingTeam) {
      return NextResponse.json(
        { error: 'Team not found' },
        { status: 404 }
      );
    }

    // Get all issues for this team to handle them properly
    const issues = await db
      .select({ id: schema.issues.id })
      .from(schema.issues)
      .where(eq(schema.issues.team_id, id));

    // Delete related data in proper order to avoid foreign key constraint issues
    for (const issue of issues) {
      // Delete issue relations
      await db
        .delete(schema.issueRelationsTable)
        .where(eq(schema.issueRelationsTable.issue_id, issue.id));
      await db
        .delete(schema.issueRelationsTable)
        .where(eq(schema.issueRelationsTable.related_issue_id, issue.id));
      // Delete issue labels
      await db
        .delete(schema.issueLabels)
        .where(eq(schema.issueLabels.issue_id, issue.id));
      // Delete comments
      await db
        .delete(schema.comments)
        .where(eq(schema.comments.issue_id, issue.id));
      // Delete activities
      await db
        .delete(schema.activities)
        .where(eq(schema.activities.issue_id, issue.id));
      // Delete GitHub related data
      await db
        .delete(schema.githubPullRequests)
        .where(eq(schema.githubPullRequests.issue_id, issue.id));
      await db
        .delete(schema.githubCommits)
        .where(eq(schema.githubCommits.issue_id, issue.id));
    }

    // Delete issues
    await db
      .delete(schema.issues)
      .where(eq(schema.issues.team_id, id));

    // Delete cycles
    await db
      .delete(schema.cycles)
      .where(eq(schema.cycles.team_id, id));

    // Delete projects belonging to this team
    const projects = await db
      .select({ id: schema.projects.id })
      .from(schema.projects)
      .where(eq(schema.projects.team_id, id));

    for (const project of projects) {
      await db
        .delete(schema.milestones)
        .where(eq(schema.milestones.project_id, project.id));
      await db
        .delete(schema.projectDependencies)
        .where(eq(schema.projectDependencies.project_id, project.id));
      await db
        .delete(schema.projectDependencies)
        .where(eq(schema.projectDependencies.depends_on_id, project.id));
    }
    await db
      .delete(schema.projects)
      .where(eq(schema.projects.team_id, id));

    // Delete labels
    await db
      .delete(schema.labels)
      .where(eq(schema.labels.team_id, id));

    // Delete issue counter
    await db
      .delete(schema.issueCounters)
      .where(eq(schema.issueCounters.team_id, id));

    // Delete GitHub related data
    await db
      .delete(schema.githubAutomations)
      .where(eq(schema.githubAutomations.team_id, id));
    await db
      .delete(schema.githubRepos)
      .where(eq(schema.githubRepos.team_id, id));

    // Delete asks related data
    const asks = await db
      .select({ id: schema.asks.id })
      .from(schema.asks)
      .where(eq(schema.asks.team_id, id));

    for (const ask of asks) {
      await db
        .delete(schema.askComments)
        .where(eq(schema.askComments.ask_id, ask.id));
    }
    await db
      .delete(schema.asks)
      .where(eq(schema.asks.team_id, id));
    await db
      .delete(schema.askChannels)
      .where(eq(schema.askChannels.team_id, id));

    // Delete team members (should cascade, but let's be explicit)
    await db
      .delete(schema.teamMembers)
      .where(eq(schema.teamMembers.team_id, id));

    // Finally, delete the team
    await db
      .delete(schema.teams)
      .where(eq(schema.teams.id, id));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting team:', error);
    return NextResponse.json(
      { error: 'Failed to delete team' },
      { status: 500 }
    );
  }
}
