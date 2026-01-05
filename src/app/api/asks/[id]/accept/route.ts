import { NextRequest, NextResponse } from 'next/server';
import { getDb, generateId, getNextIdentifier } from '@/lib/db';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const db = getDb();
  const { id } = await params;
  const body = await request.json();
  const now = new Date().toISOString();

  // Get the ask
  const ask = db.prepare('SELECT * FROM asks WHERE id = ?').get(id) as Record<string, unknown> | undefined;

  if (!ask) {
    return NextResponse.json({ error: 'Ask not found' }, { status: 404 });
  }

  if (ask.status === 'accepted') {
    return NextResponse.json({ error: 'Ask already accepted' }, { status: 400 });
  }

  // Create a new issue from the ask
  const issueId = generateId();
  const teamId = (ask.team_id as string) || 'team-1';
  const identifier = getNextIdentifier(teamId);

  const maxOrder = db.prepare('SELECT MAX(sort_order) as max FROM issues').get() as { max: number | null };
  const sortOrder = (maxOrder.max ?? -1) + 1;

  db.prepare(`
    INSERT INTO issues (id, identifier, title, description, status, priority, assignee_id, project_id, team_id, sort_order, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    issueId,
    identifier,
    ask.title,
    ask.description || null,
    body.status || 'todo',
    ask.priority || 'none',
    body.assignee_id || null,
    body.project_id || null,
    teamId,
    sortOrder,
    now,
    now
  );

  // Update the ask status to accepted and link to issue
  db.prepare(`
    UPDATE asks SET status = 'accepted', issue_id = ?, updated_at = ? WHERE id = ?
  `).run(issueId, now, id);

  // Get the created issue
  const issue = db.prepare(`
    SELECT i.*, GROUP_CONCAT(il.label_id) as label_ids
    FROM issues i
    LEFT JOIN issue_labels il ON i.id = il.issue_id
    WHERE i.id = ?
    GROUP BY i.id
  `).get(issueId) as Record<string, unknown>;

  const updatedAsk = db.prepare('SELECT * FROM asks WHERE id = ?').get(id);

  return NextResponse.json({
    ask: updatedAsk,
    issue: {
      ...issue,
      labels: issue.label_ids ? (issue.label_ids as string).split(',') : [],
    },
  });
}
