import { NextRequest, NextResponse } from 'next/server';
import { getDb, generateId } from '@/lib/db';

interface GitHubRepoRow {
  id: string;
  team_id: string;
  repo_owner: string;
  repo_name: string;
  installation_id: string | null;
  created_at: string;
}

// GET: List all connected GitHub repos for a team
export async function GET(request: NextRequest) {
  const db = getDb();
  const { searchParams } = new URL(request.url);
  const teamId = searchParams.get('teamId');

  if (!teamId) {
    return NextResponse.json({ error: 'teamId is required' }, { status: 400 });
  }

  const repos = db.prepare(`
    SELECT * FROM github_repos
    WHERE team_id = ?
    ORDER BY created_at DESC
  `).all(teamId) as GitHubRepoRow[];

  const formattedRepos = repos.map((repo) => ({
    id: repo.id,
    teamId: repo.team_id,
    repoOwner: repo.repo_owner,
    repoName: repo.repo_name,
    installationId: repo.installation_id,
    createdAt: repo.created_at,
  }));

  return NextResponse.json(formattedRepos);
}

// POST: Connect a new GitHub repo
export async function POST(request: NextRequest) {
  try {
    const db = getDb();
    const body = await request.json();
    const { teamId, repoOwner, repoName, installationId } = body;

    if (!teamId || !repoOwner || !repoName) {
      return NextResponse.json(
        { error: 'teamId, repoOwner, and repoName are required' },
        { status: 400 }
      );
    }

    // Check if team exists
    const team = db.prepare('SELECT id FROM teams WHERE id = ?').get(teamId);
    if (!team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 });
    }

    // Check if repo is already connected
    const existingRepo = db.prepare(`
      SELECT id FROM github_repos
      WHERE team_id = ? AND repo_owner = ? AND repo_name = ?
    `).get(teamId, repoOwner, repoName);

    if (existingRepo) {
      return NextResponse.json(
        { error: 'This repository is already connected to this team' },
        { status: 409 }
      );
    }

    const id = generateId();
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO github_repos (id, team_id, repo_owner, repo_name, installation_id, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, teamId, repoOwner, repoName, installationId || null, now);

    const repo = {
      id,
      teamId,
      repoOwner,
      repoName,
      installationId: installationId || null,
      createdAt: now,
    };

    return NextResponse.json(repo, { status: 201 });
  } catch (error) {
    console.error('Error connecting GitHub repo:', error);
    return NextResponse.json(
      { error: 'Failed to connect GitHub repository' },
      { status: 500 }
    );
  }
}
