import { NextRequest, NextResponse } from 'next/server';
import { getDb, generateId } from '@/lib/db';

interface CommitRow {
  id: string;
  issue_id: string;
  repo_id: string;
  sha: string;
  message: string;
  author: string | null;
  url: string;
  created_at: string;
  repo_owner?: string;
  repo_name?: string;
}

// GET: Get all commits linked to an issue
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const db = getDb();
  const { id: issueId } = await params;

  // Check if issue exists
  const issue = db.prepare('SELECT id FROM issues WHERE id = ?').get(issueId);
  if (!issue) {
    return NextResponse.json({ error: 'Issue not found' }, { status: 404 });
  }

  const commits = db.prepare(`
    SELECT
      c.*,
      r.repo_owner,
      r.repo_name
    FROM github_commits c
    JOIN github_repos r ON r.id = c.repo_id
    WHERE c.issue_id = ?
    ORDER BY c.created_at DESC
  `).all(issueId) as CommitRow[];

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
    const db = getDb();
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
    const issue = db.prepare('SELECT id FROM issues WHERE id = ?').get(issueId);
    if (!issue) {
      return NextResponse.json({ error: 'Issue not found' }, { status: 404 });
    }

    // Check if repo exists
    const repo = db.prepare('SELECT id, repo_owner, repo_name FROM github_repos WHERE id = ?').get(repoId) as {
      id: string;
      repo_owner: string;
      repo_name: string;
    } | undefined;
    if (!repo) {
      return NextResponse.json({ error: 'Repository not found' }, { status: 404 });
    }

    // Check if commit is already linked (by sha)
    const existingCommit = db.prepare(`
      SELECT id FROM github_commits
      WHERE issue_id = ? AND sha = ?
    `).get(issueId, sha);

    if (existingCommit) {
      return NextResponse.json(
        { error: 'This commit is already linked to this issue' },
        { status: 409 }
      );
    }

    const id = generateId();
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO github_commits (id, issue_id, repo_id, sha, message, author, url, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, issueId, repoId, sha, message, author || null, url, now);

    const commit = {
      id,
      issueId,
      repoId,
      sha,
      message,
      author: author || null,
      url,
      createdAt: now,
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
