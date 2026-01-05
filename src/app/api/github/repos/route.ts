import { NextRequest, NextResponse } from 'next/server';
import { db, generateId } from '@/lib/db';
import { eq, desc } from 'drizzle-orm';
import * as schema from '@/lib/db/schema';

// GET: List all connected GitHub repos for a team
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const teamId = searchParams.get('teamId');

  if (!teamId) {
    return NextResponse.json({ error: 'teamId is required' }, { status: 400 });
  }

  const repos = await db
    .select()
    .from(schema.githubRepos)
    .where(eq(schema.githubRepos.team_id, teamId))
    .orderBy(desc(schema.githubRepos.created_at));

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
    const body = await request.json();
    const { teamId, repoOwner, repoName, installationId } = body;

    if (!teamId || !repoOwner || !repoName) {
      return NextResponse.json(
        { error: 'teamId, repoOwner, and repoName are required' },
        { status: 400 }
      );
    }

    // Check if team exists
    const team = await db.query.teams.findFirst({
      where: eq(schema.teams.id, teamId),
      columns: { id: true },
    });
    if (!team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 });
    }

    // Check if repo is already connected
    const existingRepo = await db.query.githubRepos.findFirst({
      where: (repos, { and, eq }) =>
        and(
          eq(repos.team_id, teamId),
          eq(repos.repo_owner, repoOwner),
          eq(repos.repo_name, repoName)
        ),
      columns: { id: true },
    });

    if (existingRepo) {
      return NextResponse.json(
        { error: 'This repository is already connected to this team' },
        { status: 409 }
      );
    }

    const id = generateId();

    await db.insert(schema.githubRepos).values({
      id,
      team_id: teamId,
      repo_owner: repoOwner,
      repo_name: repoName,
      installation_id: installationId || null,
    });

    const [createdRepo] = await db
      .select()
      .from(schema.githubRepos)
      .where(eq(schema.githubRepos.id, id));

    const repo = {
      id: createdRepo.id,
      teamId: createdRepo.team_id,
      repoOwner: createdRepo.repo_owner,
      repoName: createdRepo.repo_name,
      installationId: createdRepo.installation_id,
      createdAt: createdRepo.created_at,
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
