import { NextRequest, NextResponse } from 'next/server';
import { db, generateId } from '@/lib/db';
import { eq, and } from 'drizzle-orm';
import * as schema from '@/lib/db/schema';

// Helper function to extract issue identifier from branch name or PR title
function extractIssueIdentifier(text: string): string | null {
  // Match patterns like "eng-123", "ENG-123", "eng123", etc.
  const patterns = [
    /\b([a-zA-Z]+-\d+)\b/i,  // Standard format: ENG-123
    /\b([a-zA-Z]+)(\d+)\b/i, // Without dash: ENG123
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      if (match[2]) {
        // Format without dash - add it
        return `${match[1].toUpperCase()}-${match[2]}`;
      }
      return match[1].toUpperCase();
    }
  }
  return null;
}

// POST: Handle GitHub webhook events (simulated)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const {
      event,         // 'pull_request' | 'push' | 'create' (branch)
      action,        // 'opened' | 'closed' | 'merged' | 'synchronize'
      repoOwner,
      repoName,
      prNumber,
      prTitle,
      prState,       // 'open' | 'merged' | 'closed'
      branch,
      commitSha,
      commitMessage,
      commitAuthor,
      commitUrl,
      prUrl,
      userId,        // Optional: user who triggered the event (for auto-assign)
    } = body;

    // Find the connected repo
    const repo = await db.query.githubRepos.findFirst({
      where: and(
        eq(schema.githubRepos.repo_owner, repoOwner),
        eq(schema.githubRepos.repo_name, repoName)
      ),
    });

    if (!repo) {
      return NextResponse.json(
        { message: 'Repository not connected' },
        { status: 200 } // Return 200 to acknowledge webhook even if repo not connected
      );
    }

    // Get automation settings for the team
    const automation = await db.query.githubAutomations.findFirst({
      where: eq(schema.githubAutomations.team_id, repo.team_id),
    });

    // Try to find the linked issue
    let issueIdentifier: string | null = null;
    if (branch) {
      issueIdentifier = extractIssueIdentifier(branch);
    }
    if (!issueIdentifier && prTitle) {
      issueIdentifier = extractIssueIdentifier(prTitle);
    }
    if (!issueIdentifier && commitMessage) {
      issueIdentifier = extractIssueIdentifier(commitMessage);
    }

    let issue: {
      id: string;
      identifier: string;
      team_id: string;
      assignee_id: string | null;
      status: string;
    } | undefined;

    if (issueIdentifier) {
      issue = await db.query.issues.findFirst({
        where: eq(schema.issues.identifier, issueIdentifier),
        columns: { id: true, identifier: true, team_id: true, assignee_id: true, status: true },
      });
    }

    const results: string[] = [];

    // Handle different webhook events
    switch (event) {
      case 'create': {
        // Branch created - could auto-assign or auto-progress
        if (issue && automation) {
          if (automation.auto_assign_on_branch && userId && !issue.assignee_id) {
            await db
              .update(schema.issues)
              .set({ assignee_id: userId, updated_at: new Date() })
              .where(eq(schema.issues.id, issue.id));
            results.push(`Auto-assigned issue ${issue.identifier} to user`);
          }

          if (automation.auto_progress_on_branch && issue.status !== 'in_progress' && issue.status !== 'done') {
            await db
              .update(schema.issues)
              .set({ status: 'in_progress', updated_at: new Date() })
              .where(eq(schema.issues.id, issue.id));
            results.push(`Auto-moved issue ${issue.identifier} to In Progress`);
          }
        }
        break;
      }

      case 'pull_request': {
        if (!prNumber || !prTitle || !prUrl) {
          return NextResponse.json({ error: 'Missing PR details' }, { status: 400 });
        }

        if (action === 'opened' || action === 'synchronize') {
          // Check if PR exists
          const existingPr = await db.query.githubPullRequests.findFirst({
            where: and(
              eq(schema.githubPullRequests.repo_id, repo.id),
              eq(schema.githubPullRequests.pr_number, prNumber)
            ),
            columns: { id: true },
          });

          if (!existingPr && issue) {
            // Create PR link
            const prId = generateId();
            await db.insert(schema.githubPullRequests).values({
              id: prId,
              issue_id: issue.id,
              repo_id: repo.id,
              pr_number: prNumber,
              title: prTitle,
              state: prState || 'open',
              branch: branch || null,
              url: prUrl,
            });
            results.push(`Linked PR #${prNumber} to issue ${issue.identifier}`);

            // Auto-progress when PR opened
            if (automation?.auto_progress_on_branch && issue.status !== 'in_progress' && issue.status !== 'done') {
              await db
                .update(schema.issues)
                .set({ status: 'in_progress', updated_at: new Date() })
                .where(eq(schema.issues.id, issue.id));
              results.push(`Auto-moved issue ${issue.identifier} to In Progress`);
            }
          } else if (existingPr) {
            // Update existing PR
            await db
              .update(schema.githubPullRequests)
              .set({ title: prTitle, state: prState || 'open', updated_at: new Date() })
              .where(
                and(
                  eq(schema.githubPullRequests.repo_id, repo.id),
                  eq(schema.githubPullRequests.pr_number, prNumber)
                )
              );
            results.push(`Updated PR #${prNumber}`);
          }
        } else if (action === 'closed' || action === 'merged') {
          // Update PR state
          const newState = prState === 'merged' || action === 'merged' ? 'merged' : 'closed';
          await db
            .update(schema.githubPullRequests)
            .set({ state: newState, updated_at: new Date() })
            .where(
              and(
                eq(schema.githubPullRequests.repo_id, repo.id),
                eq(schema.githubPullRequests.pr_number, prNumber)
              )
            );
          results.push(`Updated PR #${prNumber} to ${newState}`);

          // Auto-done on merge
          if (newState === 'merged' && issue && automation?.auto_done_on_merge) {
            await db
              .update(schema.issues)
              .set({ status: 'done', updated_at: new Date() })
              .where(eq(schema.issues.id, issue.id));
            results.push(`Auto-moved issue ${issue.identifier} to Done`);
          }
        }
        break;
      }

      case 'push': {
        if (!commitSha || !commitMessage || !commitUrl) {
          return NextResponse.json({ error: 'Missing commit details' }, { status: 400 });
        }

        if (issue) {
          // Check if commit already linked
          const existingCommit = await db.query.githubCommits.findFirst({
            where: and(
              eq(schema.githubCommits.sha, commitSha),
              eq(schema.githubCommits.issue_id, issue.id)
            ),
            columns: { id: true },
          });

          if (!existingCommit) {
            const commitId = generateId();
            await db.insert(schema.githubCommits).values({
              id: commitId,
              issue_id: issue.id,
              repo_id: repo.id,
              sha: commitSha,
              message: commitMessage,
              author: commitAuthor || null,
              url: commitUrl,
            });
            results.push(`Linked commit ${commitSha.substring(0, 7)} to issue ${issue.identifier}`);
          }
        }
        break;
      }
    }

    return NextResponse.json({
      success: true,
      results,
      issueIdentifier,
      issueFound: !!issue,
    });
  } catch (error) {
    console.error('Error processing webhook:', error);
    return NextResponse.json(
      { error: 'Failed to process webhook' },
      { status: 500 }
    );
  }
}
