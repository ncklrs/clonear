import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

// DELETE: Disconnect a GitHub repo
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const db = getDb();
    const { id } = await params;

    // Check if repo exists
    const repo = db.prepare('SELECT id FROM github_repos WHERE id = ?').get(id);
    if (!repo) {
      return NextResponse.json({ error: 'Repository not found' }, { status: 404 });
    }

    // Delete associated pull requests and commits first (cascade should handle this, but be explicit)
    db.prepare('DELETE FROM github_pull_requests WHERE repo_id = ?').run(id);
    db.prepare('DELETE FROM github_commits WHERE repo_id = ?').run(id);

    // Delete the repo
    db.prepare('DELETE FROM github_repos WHERE id = ?').run(id);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error disconnecting GitHub repo:', error);
    return NextResponse.json(
      { error: 'Failed to disconnect GitHub repository' },
      { status: 500 }
    );
  }
}

// GET: Get a specific repo
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const db = getDb();
  const { id } = await params;

  const repo = db.prepare('SELECT * FROM github_repos WHERE id = ?').get(id) as {
    id: string;
    team_id: string;
    repo_owner: string;
    repo_name: string;
    installation_id: string | null;
    created_at: string;
  } | undefined;

  if (!repo) {
    return NextResponse.json({ error: 'Repository not found' }, { status: 404 });
  }

  return NextResponse.json({
    id: repo.id,
    teamId: repo.team_id,
    repoOwner: repo.repo_owner,
    repoName: repo.repo_name,
    installationId: repo.installation_id,
    createdAt: repo.created_at,
  });
}
