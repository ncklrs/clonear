import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

interface AutomationRow {
  team_id: string;
  auto_assign_on_branch: number;
  auto_progress_on_branch: number;
  auto_done_on_merge: number;
}

// GET: Get automation settings for a team
export async function GET(request: NextRequest) {
  const db = getDb();
  const { searchParams } = new URL(request.url);
  const teamId = searchParams.get('teamId');

  if (!teamId) {
    return NextResponse.json({ error: 'teamId is required' }, { status: 400 });
  }

  // Check if team exists
  const team = db.prepare('SELECT id FROM teams WHERE id = ?').get(teamId);
  if (!team) {
    return NextResponse.json({ error: 'Team not found' }, { status: 404 });
  }

  const automation = db.prepare(`
    SELECT * FROM github_automations WHERE team_id = ?
  `).get(teamId) as AutomationRow | undefined;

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
    autoAssignOnBranch: !!automation.auto_assign_on_branch,
    autoProgressOnBranch: !!automation.auto_progress_on_branch,
    autoDoneOnMerge: !!automation.auto_done_on_merge,
  });
}

// PUT: Update automation settings for a team
export async function PUT(request: NextRequest) {
  try {
    const db = getDb();
    const body = await request.json();
    const { teamId, autoAssignOnBranch, autoProgressOnBranch, autoDoneOnMerge } = body;

    if (!teamId) {
      return NextResponse.json({ error: 'teamId is required' }, { status: 400 });
    }

    // Check if team exists
    const team = db.prepare('SELECT id FROM teams WHERE id = ?').get(teamId);
    if (!team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 });
    }

    // Check if settings already exist
    const existing = db.prepare(`
      SELECT team_id FROM github_automations WHERE team_id = ?
    `).get(teamId);

    if (existing) {
      // Update existing settings
      db.prepare(`
        UPDATE github_automations
        SET auto_assign_on_branch = ?,
            auto_progress_on_branch = ?,
            auto_done_on_merge = ?
        WHERE team_id = ?
      `).run(
        autoAssignOnBranch ? 1 : 0,
        autoProgressOnBranch ? 1 : 0,
        autoDoneOnMerge ? 1 : 0,
        teamId
      );
    } else {
      // Insert new settings
      db.prepare(`
        INSERT INTO github_automations (team_id, auto_assign_on_branch, auto_progress_on_branch, auto_done_on_merge)
        VALUES (?, ?, ?, ?)
      `).run(
        teamId,
        autoAssignOnBranch ? 1 : 0,
        autoProgressOnBranch ? 1 : 0,
        autoDoneOnMerge ? 1 : 0
      );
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
