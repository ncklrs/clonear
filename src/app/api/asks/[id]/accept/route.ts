import { NextRequest, NextResponse } from 'next/server';
import { db, generateId, getNextIdentifier } from '@/lib/db';
import { eq, sql, desc } from 'drizzle-orm';
import * as schema from '@/lib/db/schema';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();

  // Get the ask
  const ask = await db.query.asks.findFirst({
    where: eq(schema.asks.id, id),
  });

  if (!ask) {
    return NextResponse.json({ error: 'Ask not found' }, { status: 404 });
  }

  if (ask.status === 'accepted') {
    return NextResponse.json({ error: 'Ask already accepted' }, { status: 400 });
  }

  // Create a new issue from the ask
  const issueId = generateId();
  const teamId = ask.team_id || 'team-1';
  const identifier = await getNextIdentifier(teamId);

  // Get max sort_order
  const [maxOrderResult] = await db
    .select({ max: sql<number>`MAX(${schema.issues.sort_order})` })
    .from(schema.issues);
  const sortOrder = (maxOrderResult?.max ?? -1) + 1;

  // Insert the new issue
  await db.insert(schema.issues).values({
    id: issueId,
    identifier,
    title: ask.title,
    description: ask.description || null,
    status: body.status || 'todo',
    priority: ask.priority || 'none',
    assignee_id: body.assignee_id || null,
    project_id: body.project_id || null,
    team_id: teamId,
    sort_order: sortOrder,
  });

  // Update the ask status to accepted and link to issue
  await db
    .update(schema.asks)
    .set({ status: 'accepted', issue_id: issueId, updated_at: new Date() })
    .where(eq(schema.asks.id, id));

  // Get the created issue with labels
  const issue = await db.query.issues.findFirst({
    where: eq(schema.issues.id, issueId),
    with: {
      labels: {
        with: {
          label: true,
        },
      },
    },
  });

  const updatedAsk = await db.query.asks.findFirst({
    where: eq(schema.asks.id, id),
  });

  return NextResponse.json({
    ask: updatedAsk,
    issue: {
      ...issue,
      labels: issue?.labels?.map((il) => il.label_id) || [],
    },
  });
}
