import { NextRequest, NextResponse } from 'next/server';
import { db, generateId } from '@/lib/db';
import { eq, and, desc } from 'drizzle-orm';
import * as schema from '@/lib/db/schema';
import { GitHubPRState } from '@/types';

// GET: Get all PRs linked to an issue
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

  const prs = await db
    .select({
      id: schema.githubPullRequests.id,
      issue_id: schema.githubPullRequests.issue_id,
      repo_id: schema.githubPullRequests.repo_id,
      pr_number: schema.githubPullRequests.pr_number,
      title: schema.githubPullRequests.title,
      state: schema.githubPullRequests.state,
      branch: schema.githubPullRequests.branch,
      url: schema.githubPullRequests.url,
      created_at: schema.githubPullRequests.created_at,
      updated_at: schema.githubPullRequests.updated_at,
      repo_owner: schema.githubRepos.repo_owner,
      repo_name: schema.githubRepos.repo_name,
    })
    .from(schema.githubPullRequests)
    .innerJoin(schema.githubRepos, eq(schema.githubRepos.id, schema.githubPullRequests.repo_id))
    .where(eq(schema.githubPullRequests.issue_id, issueId))
    .orderBy(desc(schema.githubPullRequests.created_at));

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

    // Check if PR is already linked
    const existingPr = await db.query.githubPullRequests.findFirst({
      where: and(
        eq(schema.githubPullRequests.issue_id, issueId),
        eq(schema.githubPullRequests.repo_id, repoId),
        eq(schema.githubPullRequests.pr_number, prNumber)
      ),
      columns: { id: true },
    });

    if (existingPr) {
      return NextResponse.json(
        { error: 'This PR is already linked to this issue' },
        { status: 409 }
      );
    }

    const id = generateId();
    const prState = state || 'open';

    const [createdPr] = await db
      .insert(schema.githubPullRequests)
      .values({
        id,
        issue_id: issueId,
        repo_id: repoId,
        pr_number: prNumber,
        title,
        state: prState,
        branch: branch || null,
        url,
      })
      .returning();

    const pr = {
      id: createdPr.id,
      issueId: createdPr.issue_id,
      repoId: createdPr.repo_id,
      prNumber: createdPr.pr_number,
      title: createdPr.title,
      state: createdPr.state as GitHubPRState,
      branch: createdPr.branch,
      url: createdPr.url,
      createdAt: createdPr.created_at,
      updatedAt: createdPr.updated_at,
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
    const { id: issueId } = await params;
    const { searchParams } = new URL(request.url);
    const prId = searchParams.get('prId');

    if (!prId) {
      return NextResponse.json({ error: 'prId is required' }, { status: 400 });
    }

    // Check if PR exists and belongs to this issue
    const pr = await db.query.githubPullRequests.findFirst({
      where: and(
        eq(schema.githubPullRequests.id, prId),
        eq(schema.githubPullRequests.issue_id, issueId)
      ),
      columns: { id: true },
    });

    if (!pr) {
      return NextResponse.json(
        { error: 'Pull request not found or does not belong to this issue' },
        { status: 404 }
      );
    }

    await db.delete(schema.githubPullRequests).where(eq(schema.githubPullRequests.id, prId));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error unlinking PR:', error);
    return NextResponse.json(
      { error: 'Failed to unlink pull request' },
      { status: 500 }
    );
  }
}
