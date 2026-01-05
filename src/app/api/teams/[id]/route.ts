import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

interface TeamMember {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  role: string;
  created_at: string;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();

  const team = db.prepare('SELECT * FROM teams WHERE id = ?').get(id);

  if (!team) {
    return NextResponse.json(
      { error: 'Team not found' },
      { status: 404 }
    );
  }

  // Get team members with their details
  const members = db.prepare(`
    SELECT
      u.id,
      u.name,
      u.email,
      u.avatar,
      tm.role,
      tm.created_at
    FROM team_members tm
    JOIN users u ON tm.user_id = u.id
    WHERE tm.team_id = ?
    ORDER BY
      CASE tm.role
        WHEN 'owner' THEN 1
        WHEN 'admin' THEN 2
        ELSE 3
      END,
      tm.created_at ASC
  `).all(id) as TeamMember[];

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

    const db = getDb();

    const existingTeam = db.prepare('SELECT * FROM teams WHERE id = ?').get(id);
    if (!existingTeam) {
      return NextResponse.json(
        { error: 'Team not found' },
        { status: 404 }
      );
    }

    // If key is being changed, check for uniqueness
    if (key) {
      const teamWithKey = db.prepare('SELECT id FROM teams WHERE key = ? AND id != ?').get(key, id);
      if (teamWithKey) {
        return NextResponse.json(
          { error: 'A team with this key already exists' },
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
    if (key !== undefined) {
      updates.push('key = ?');
      values.push(key.toUpperCase());
    }
    if (color !== undefined) {
      updates.push('color = ?');
      values.push(color);
    }
    if (icon !== undefined) {
      updates.push('icon = ?');
      values.push(icon);
    }

    if (updates.length === 0) {
      return NextResponse.json(
        { error: 'No fields to update' },
        { status: 400 }
      );
    }

    values.push(id);
    db.prepare(`UPDATE teams SET ${updates.join(', ')} WHERE id = ?`).run(...values);

    const team = db.prepare('SELECT * FROM teams WHERE id = ?').get(id);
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
    const db = getDb();

    const existingTeam = db.prepare('SELECT * FROM teams WHERE id = ?').get(id);
    if (!existingTeam) {
      return NextResponse.json(
        { error: 'Team not found' },
        { status: 404 }
      );
    }

    // Get all issues for this team to handle them properly
    const issues = db.prepare('SELECT id FROM issues WHERE team_id = ?').all(id) as { id: string }[];

    // Delete related data in proper order to avoid foreign key constraint issues
    for (const issue of issues) {
      // Delete issue relations
      db.prepare('DELETE FROM issue_relations WHERE issue_id = ? OR related_issue_id = ?').run(issue.id, issue.id);
      // Delete issue labels
      db.prepare('DELETE FROM issue_labels WHERE issue_id = ?').run(issue.id);
      // Delete comments
      db.prepare('DELETE FROM comments WHERE issue_id = ?').run(issue.id);
      // Delete activities
      db.prepare('DELETE FROM activities WHERE issue_id = ?').run(issue.id);
      // Delete GitHub related data
      db.prepare('DELETE FROM github_pull_requests WHERE issue_id = ?').run(issue.id);
      db.prepare('DELETE FROM github_commits WHERE issue_id = ?').run(issue.id);
    }

    // Delete issues
    db.prepare('DELETE FROM issues WHERE team_id = ?').run(id);

    // Delete cycles
    db.prepare('DELETE FROM cycles WHERE team_id = ?').run(id);

    // Delete projects belonging to this team
    const projects = db.prepare('SELECT id FROM projects WHERE team_id = ?').all(id) as { id: string }[];
    for (const project of projects) {
      db.prepare('DELETE FROM milestones WHERE project_id = ?').run(project.id);
      db.prepare('DELETE FROM project_dependencies WHERE project_id = ? OR depends_on_id = ?').run(project.id, project.id);
    }
    db.prepare('DELETE FROM projects WHERE team_id = ?').run(id);

    // Delete labels
    db.prepare('DELETE FROM labels WHERE team_id = ?').run(id);

    // Delete issue counter
    db.prepare('DELETE FROM issue_counters WHERE team_id = ?').run(id);

    // Delete GitHub related data
    db.prepare('DELETE FROM github_automations WHERE team_id = ?').run(id);
    db.prepare('DELETE FROM github_repos WHERE team_id = ?').run(id);

    // Delete asks related data
    const asks = db.prepare('SELECT id FROM asks WHERE team_id = ?').all(id) as { id: string }[];
    for (const ask of asks) {
      db.prepare('DELETE FROM ask_comments WHERE ask_id = ?').run(ask.id);
    }
    db.prepare('DELETE FROM asks WHERE team_id = ?').run(id);
    db.prepare('DELETE FROM ask_channels WHERE team_id = ?').run(id);

    // Delete team members (should cascade, but let's be explicit)
    db.prepare('DELETE FROM team_members WHERE team_id = ?').run(id);

    // Finally, delete the team
    db.prepare('DELETE FROM teams WHERE id = ?').run(id);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting team:', error);
    return NextResponse.json(
      { error: 'Failed to delete team' },
      { status: 500 }
    );
  }
}
