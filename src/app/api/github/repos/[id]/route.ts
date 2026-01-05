import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { eq } from 'drizzle-orm';
import * as schema from '@/lib/db/schema';

// DELETE: Disconnect a GitHub repo
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Check if repo exists
    const repo = await db.query.githubRepos.findFirst({
      where: eq(schema.githubRepos.id, id),
      columns: { id: true },
    });
    if (!repo) {
      return NextResponse.json({ error: 'Repository not found' }, { status: 404 });
    }

    // Delete associated pull requests and commits first (cascade should handle this, but be explicit)
    await db.delete(schema.githubPullRequests).where(eq(schema.githubPullRequests.repo_id, id));
    await db.delete(schema.githubCommits).where(eq(schema.githubCommits.repo_id, id));

    // Delete the repo
    await db.delete(schema.githubRepos).where(eq(schema.githubRepos.id, id));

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
  const { id } = await params;

  const repo = await db.query.githubRepos.findFirst({
    where: eq(schema.githubRepos.id, id),
  });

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
