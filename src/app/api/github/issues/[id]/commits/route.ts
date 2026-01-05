import { NextRequest, NextResponse } from 'next/server';
import { db, generateId } from '@/lib/db';
import { eq, and, desc } from 'drizzle-orm';
import * as schema from '@/lib/db/schema';

// GET: Get all commits linked to an issue
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: issueId } = await params;

  // Check if issue exists
  const issue = await db.query.issues.findFirst({
    where: eq(schema.issues.id, issueId),
    columns: { id: true },
  });
  if (!issue) {
    return NextResponse.json({ error: 'Issue not found' }, { status: 404 });
  }

  const commits = await db
    .select({
      id: schema.githubCommits.id,
      issue_id: schema.githubCommits.issue_id,
      repo_id: schema.githubCommits.repo_id,
      sha: schema.githubCommits.sha,
      message: schema.githubCommits.message,
      author: schema.githubCommits.author,
      url: schema.githubCommits.url,
      created_at: schema.githubCommits.created_at,
      repo_owner: schema.githubRepos.repo_owner,
      repo_name: schema.githubRepos.repo_name,
    })
    .from(schema.githubCommits)
    .innerJoin(schema.githubRepos, eq(schema.githubRepos.id, schema.githubCommits.repo_id))
    .where(eq(schema.githubCommits.issue_id, issueId))
    .orderBy(desc(schema.githubCommits.created_at));

  const formattedCommits = commits.map((commit) => ({
    id: commit.id,
    issueId: commit.issue_id,
    repoId: commit.repo_id,
    sha: commit.sha,
    message: commit.message,
    author: commit.author,
    url: commit.url,
    createdAt: commit.created_at,
    repo: {
      id: commit.repo_id,
      repoOwner: commit.repo_owner,
      repoName: commit.repo_name,
    },
  }));

  return NextResponse.json(formattedCommits);
}

// POST: Link a commit to an issue (used by webhook or manual linking)
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: issueId } = await params;
    const body = await request.json();
    const { repoId, sha, message, author, url } = body;

    // Validate required fields
    if (!repoId || !sha || !message || !url) {
      return NextResponse.json(
        { error: 'repoId, sha, message, and url are required' },
        { status: 400 }
      );
    }

    // Check if issue exists
    const issue = await db.query.issues.findFirst({
      where: eq(schema.issues.id, issueId),
      columns: { id: true },
    });
    if (!issue) {
      return NextResponse.json({ error: 'Issue not found' }, { status: 404 });
    }

    // Check if repo exists
    const repo = await db.query.githubRepos.findFirst({
      where: eq(schema.githubRepos.id, repoId),
      columns: { id: true, repo_owner: true, repo_name: true },
    });
    if (!repo) {
      return NextResponse.json({ error: 'Repository not found' }, { status: 404 });
    }

    // Check if commit is already linked (by sha)
    const existingCommit = await db.query.githubCommits.findFirst({
      where: and(
        eq(schema.githubCommits.issue_id, issueId),
        eq(schema.githubCommits.sha, sha)
      ),
      columns: { id: true },
    });

    if (existingCommit) {
      return NextResponse.json(
        { error: 'This commit is already linked to this issue' },
        { status: 409 }
      );
    }

    const id = generateId();

    const [createdCommit] = await db
      .insert(schema.githubCommits)
      .values({
        id,
        issue_id: issueId,
        repo_id: repoId,
        sha,
        message,
        author: author || null,
        url,
      })
      .returning();

    const commit = {
      id: createdCommit.id,
      issueId: createdCommit.issue_id,
      repoId: createdCommit.repo_id,
      sha: createdCommit.sha,
      message: createdCommit.message,
      author: createdCommit.author,
      url: createdCommit.url,
      createdAt: createdCommit.created_at,
      repo: {
        id: repo.id,
        repoOwner: repo.repo_owner,
        repoName: repo.repo_name,
      },
    };

    return NextResponse.json(commit, { status: 201 });
  } catch (error) {
    console.error('Error linking commit:', error);
    return NextResponse.json(
      { error: 'Failed to link commit' },
      { status: 500 }
    );
  }
}
