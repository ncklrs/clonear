import { NextRequest, NextResponse } from 'next/server';
import { getDb, generateId } from '@/lib/db';

interface IssueRow {
  id: string;
  identifier: string;
  team_id: string;
  assignee_id: string | null;
  status: string;
}

interface AutomationRow {
  team_id: string;
  auto_assign_on_branch: number;
  auto_progress_on_branch: number;
  auto_done_on_merge: number;
}

interface RepoRow {
  id: string;
  team_id: string;
  repo_owner: string;
  repo_name: string;
}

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
    const db = getDb();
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
    const repo = db.prepare(`
      SELECT * FROM github_repos
      WHERE repo_owner = ? AND repo_name = ?
    `).get(repoOwner, repoName) as RepoRow | undefined;

    if (!repo) {
      return NextResponse.json(
        { message: 'Repository not connected' },
        { status: 200 } // Return 200 to acknowledge webhook even if repo not connected
      );
    }

    // Get automation settings for the team
    const automation = db.prepare(`
      SELECT * FROM github_automations WHERE team_id = ?
    `).get(repo.team_id) as AutomationRow | undefined;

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

    let issue: IssueRow | undefined;
    if (issueIdentifier) {
      issue = db.prepare(`
        SELECT id, identifier, team_id, assignee_id, status FROM issues
        WHERE identifier = ?
      `).get(issueIdentifier) as IssueRow | undefined;
    }

    const now = new Date().toISOString();
    const results: string[] = [];

    // Handle different webhook events
    switch (event) {
      case 'create': {
        // Branch created - could auto-assign or auto-progress
        if (issue && automation) {
          if (automation.auto_assign_on_branch && userId && !issue.assignee_id) {
            db.prepare(`
              UPDATE issues SET assignee_id = ?, updated_at = ? WHERE id = ?
            `).run(userId, now, issue.id);
            results.push(`Auto-assigned issue ${issue.identifier} to user`);
          }

          if (automation.auto_progress_on_branch && issue.status !== 'in_progress' && issue.status !== 'done') {
            db.prepare(`
              UPDATE issues SET status = 'in_progress', updated_at = ? WHERE id = ?
            `).run(now, issue.id);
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
          const existingPr = db.prepare(`
            SELECT id FROM github_pull_requests
            WHERE repo_id = ? AND pr_number = ?
          `).get(repo.id, prNumber);

          if (!existingPr && issue) {
            // Create PR link
            const prId = generateId();
            db.prepare(`
              INSERT INTO github_pull_requests (id, issue_id, repo_id, pr_number, title, state, branch, url, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `).run(prId, issue.id, repo.id, prNumber, prTitle, prState || 'open', branch || null, prUrl, now, now);
            results.push(`Linked PR #${prNumber} to issue ${issue.identifier}`);

            // Auto-progress when PR opened
            if (automation?.auto_progress_on_branch && issue.status !== 'in_progress' && issue.status !== 'done') {
              db.prepare(`
                UPDATE issues SET status = 'in_progress', updated_at = ? WHERE id = ?
              `).run(now, issue.id);
              results.push(`Auto-moved issue ${issue.identifier} to In Progress`);
            }
          } else if (existingPr) {
            // Update existing PR
            db.prepare(`
              UPDATE github_pull_requests
              SET title = ?, state = ?, updated_at = ?
              WHERE repo_id = ? AND pr_number = ?
            `).run(prTitle, prState || 'open', now, repo.id, prNumber);
            results.push(`Updated PR #${prNumber}`);
          }
        } else if (action === 'closed' || action === 'merged') {
          // Update PR state
          const newState = prState === 'merged' || action === 'merged' ? 'merged' : 'closed';
          db.prepare(`
            UPDATE github_pull_requests
            SET state = ?, updated_at = ?
            WHERE repo_id = ? AND pr_number = ?
          `).run(newState, now, repo.id, prNumber);
          results.push(`Updated PR #${prNumber} to ${newState}`);

          // Auto-done on merge
          if (newState === 'merged' && issue && automation?.auto_done_on_merge) {
            db.prepare(`
              UPDATE issues SET status = 'done', updated_at = ? WHERE id = ?
            `).run(now, issue.id);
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
          const existingCommit = db.prepare(`
            SELECT id FROM github_commits WHERE sha = ? AND issue_id = ?
          `).get(commitSha, issue.id);

          if (!existingCommit) {
            const commitId = generateId();
            db.prepare(`
              INSERT INTO github_commits (id, issue_id, repo_id, sha, message, author, url, created_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            `).run(commitId, issue.id, repo.id, commitSha, commitMessage, commitAuthor || null, commitUrl, now);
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
