import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { eq } from 'drizzle-orm';
import * as schema from '@/lib/db/schema';

// GET: Get automation settings for a team
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const teamId = searchParams.get('teamId');

  if (!teamId) {
    return NextResponse.json({ error: 'teamId is required' }, { status: 400 });
  }

  // Check if team exists
  const team = await db.query.teams.findFirst({
    where: eq(schema.teams.id, teamId),
    columns: { id: true },
  });
  if (!team) {
    return NextResponse.json({ error: 'Team not found' }, { status: 404 });
  }

  const automation = await db.query.githubAutomations.findFirst({
    where: eq(schema.githubAutomations.team_id, teamId),
  });

  // Return defaults if no settings exist
  if (!automation) {
    return NextResponse.json({
      teamId,
      autoAssignOnBranch: false,
      autoProgressOnBranch: false,
      autoDoneOnMerge: false,
    });
  }

  return NextResponse.json({
    teamId: automation.team_id,
    autoAssignOnBranch: automation.auto_assign_on_branch,
    autoProgressOnBranch: automation.auto_progress_on_branch,
    autoDoneOnMerge: automation.auto_done_on_merge,
  });
}

// PUT: Update automation settings for a team
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { teamId, autoAssignOnBranch, autoProgressOnBranch, autoDoneOnMerge } = body;

    if (!teamId) {
      return NextResponse.json({ error: 'teamId is required' }, { status: 400 });
    }

    // Check if team exists
    const team = await db.query.teams.findFirst({
      where: eq(schema.teams.id, teamId),
      columns: { id: true },
    });
    if (!team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 });
    }

    // Check if settings already exist
    const existing = await db.query.githubAutomations.findFirst({
      where: eq(schema.githubAutomations.team_id, teamId),
      columns: { team_id: true },
    });

    if (existing) {
      // Update existing settings
      await db
        .update(schema.githubAutomations)
        .set({
          auto_assign_on_branch: !!autoAssignOnBranch,
          auto_progress_on_branch: !!autoProgressOnBranch,
          auto_done_on_merge: !!autoDoneOnMerge,
        })
        .where(eq(schema.githubAutomations.team_id, teamId));
    } else {
      // Insert new settings
      await db.insert(schema.githubAutomations).values({
        team_id: teamId,
        auto_assign_on_branch: !!autoAssignOnBranch,
        auto_progress_on_branch: !!autoProgressOnBranch,
        auto_done_on_merge: !!autoDoneOnMerge,
      });
    }

    return NextResponse.json({
      teamId,
      autoAssignOnBranch: !!autoAssignOnBranch,
      autoProgressOnBranch: !!autoProgressOnBranch,
      autoDoneOnMerge: !!autoDoneOnMerge,
    });
  } catch (error) {
    console.error('Error updating automation settings:', error);
    return NextResponse.json(
      { error: 'Failed to update automation settings' },
      { status: 500 }
    );
  }
}
