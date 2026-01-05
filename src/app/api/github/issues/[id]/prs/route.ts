import { NextRequest, NextResponse } from 'next/server';
import { getDb, generateId } from '@/lib/db';
import { GitHubPRState } from '@/types';

interface PullRequestRow {
  id: string;
  issue_id: string;
  repo_id: string;
  pr_number: number;
  title: string;
  state: string;
  branch: string | null;
  url: string;
  created_at: string;
  updated_at: string;
  repo_owner?: string;
  repo_name?: string;
}

// GET: Get all PRs linked to an issue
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

  const prs = db.prepare(`
    SELECT
      pr.*,
      r.repo_owner,
      r.repo_name
    FROM github_pull_requests pr
    JOIN github_repos r ON r.id = pr.repo_id
    WHERE pr.issue_id = ?
    ORDER BY pr.created_at DESC
  `).all(issueId) as PullRequestRow[];

  const formattedPrs = prs.map((pr) => ({
    id: pr.id,
    issueId: pr.issue_id,
    repoId: pr.repo_id,
    prNumber: pr.pr_number,
    title: pr.title,
    state: pr.state as GitHubPRState,
    branch: pr.branch,
    url: pr.url,
    createdAt: pr.created_at,
    updatedAt: pr.updated_at,
    repo: {
      id: pr.repo_id,
      repoOwner: pr.repo_owner,
      repoName: pr.repo_name,
    },
  }));

  return NextResponse.json(formattedPrs);
}

// POST: Link a PR manually to an issue
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const db = getDb();
    const { id: issueId } = await params;
    const body = await request.json();
    const { repoId, prNumber, title, state, branch, url } = body;

    // Validate required fields
    if (!repoId || !prNumber || !title || !url) {
      return NextResponse.json(
        { error: 'repoId, prNumber, title, and url are required' },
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

    // Check if PR is already linked
    const existingPr = db.prepare(`
      SELECT id FROM github_pull_requests
      WHERE issue_id = ? AND repo_id = ? AND pr_number = ?
    `).get(issueId, repoId, prNumber);

    if (existingPr) {
      return NextResponse.json(
        { error: 'This PR is already linked to this issue' },
        { status: 409 }
      );
    }

    const id = generateId();
    const now = new Date().toISOString();
    const prState = state || 'open';

    db.prepare(`
      INSERT INTO github_pull_requests (id, issue_id, repo_id, pr_number, title, state, branch, url, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, issueId, repoId, prNumber, title, prState, branch || null, url, now, now);

    const pr = {
      id,
      issueId,
      repoId,
      prNumber,
      title,
      state: prState as GitHubPRState,
      branch: branch || null,
      url,
      createdAt: now,
      updatedAt: now,
      repo: {
        id: repo.id,
        repoOwner: repo.repo_owner,
        repoName: repo.repo_name,
      },
    };

    return NextResponse.json(pr, { status: 201 });
  } catch (error) {
    console.error('Error linking PR:', error);
    return NextResponse.json(
      { error: 'Failed to link pull request' },
      { status: 500 }
    );
  }
}

// DELETE: Unlink a PR from an issue
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const db = getDb();
    const { id: issueId } = await params;
    const { searchParams } = new URL(request.url);
    const prId = searchParams.get('prId');

    if (!prId) {
      return NextResponse.json({ error: 'prId is required' }, { status: 400 });
    }

    // Check if PR exists and belongs to this issue
    const pr = db.prepare(`
      SELECT id FROM github_pull_requests
      WHERE id = ? AND issue_id = ?
    `).get(prId, issueId);

    if (!pr) {
      return NextResponse.json(
        { error: 'Pull request not found or does not belong to this issue' },
        { status: 404 }
      );
    }

    db.prepare('DELETE FROM github_pull_requests WHERE id = ?').run(prId);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error unlinking PR:', error);
    return NextResponse.json(
      { error: 'Failed to unlink pull request' },
      { status: 500 }
    );
  }
}
