import { NextRequest, NextResponse } from 'next/server';
import { db, generateId } from '@/lib/db';
import { eq, and, or } from 'drizzle-orm';
import * as schema from '@/lib/db/schema';
import { IssueRelationType } from '@/types';

// GET: Return all relations for an issue (both directions)
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  // Check if issue exists
  const issue = await db.query.issues.findFirst({
    where: eq(schema.issues.id, id),
    columns: { id: true },
  });

  if (!issue) {
    return NextResponse.json({ error: 'Issue not found' }, { status: 404 });
  }

  // Get relations where this issue is the source
  const outgoingRelations = await db
    .select({
      id: schema.issueRelationsTable.id,
      issue_id: schema.issueRelationsTable.issue_id,
      related_issue_id: schema.issueRelationsTable.related_issue_id,
      type: schema.issueRelationsTable.type,
      created_at: schema.issueRelationsTable.created_at,
      identifier: schema.issues.identifier,
      title: schema.issues.title,
      status: schema.issues.status,
      priority: schema.issues.priority,
    })
    .from(schema.issueRelationsTable)
    .innerJoin(schema.issues, eq(schema.issues.id, schema.issueRelationsTable.related_issue_id))
    .where(eq(schema.issueRelationsTable.issue_id, id));

  // Get relations where this issue is the target
  const incomingRelations = await db
    .select({
      id: schema.issueRelationsTable.id,
      issue_id: schema.issueRelationsTable.issue_id,
      related_issue_id: schema.issueRelationsTable.related_issue_id,
      type: schema.issueRelationsTable.type,
      created_at: schema.issueRelationsTable.created_at,
      identifier: schema.issues.identifier,
      title: schema.issues.title,
      status: schema.issues.status,
      priority: schema.issues.priority,
    })
    .from(schema.issueRelationsTable)
    .innerJoin(schema.issues, eq(schema.issues.id, schema.issueRelationsTable.issue_id))
    .where(eq(schema.issueRelationsTable.related_issue_id, id));

  // Transform outgoing relations
  const outgoing = outgoingRelations.map(rel => ({
    id: rel.id,
    issueId: rel.issue_id,
    relatedIssueId: rel.related_issue_id,
    type: rel.type as IssueRelationType,
    createdAt: rel.created_at,
    relatedIssue: {
      id: rel.related_issue_id,
      identifier: rel.identifier,
      title: rel.title,
      status: rel.status,
      priority: rel.priority,
    },
  }));

  // Transform incoming relations and flip the type perspective
  const incoming = incomingRelations.map(rel => {
    // Flip the relation type for the perspective of this issue
    let flippedType = rel.type as IssueRelationType;
    if (rel.type === 'blocks') {
      flippedType = 'blocked_by';
    } else if (rel.type === 'blocked_by') {
      flippedType = 'blocks';
    }

    return {
      id: rel.id,
      issueId: rel.related_issue_id, // From this issue's perspective
      relatedIssueId: rel.issue_id,   // The other issue
      type: flippedType,
      createdAt: rel.created_at,
      relatedIssue: {
        id: rel.issue_id,
        identifier: rel.identifier,
        title: rel.title,
        status: rel.status,
        priority: rel.priority,
      },
    };
  });

  // Combine and deduplicate (for symmetric relations like 'relates_to' and 'duplicate')
  const allRelations = [...outgoing, ...incoming];

  return NextResponse.json(allRelations);
}

// POST: Create a new relation
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();

  const { relatedIssueId, type } = body as { relatedIssueId: string; type: IssueRelationType };

  // Validate required fields
  if (!relatedIssueId || !type) {
    return NextResponse.json(
      { error: 'relatedIssueId and type are required' },
      { status: 400 }
    );
  }

  // Validate type
  const validTypes: IssueRelationType[] = ['blocks', 'blocked_by', 'relates_to', 'duplicate'];
  if (!validTypes.includes(type)) {
    return NextResponse.json(
      { error: 'Invalid relation type. Must be one of: blocks, blocked_by, relates_to, duplicate' },
      { status: 400 }
    );
  }

  // Check if source issue exists
  const sourceIssue = await db.query.issues.findFirst({
    where: eq(schema.issues.id, id),
    columns: { id: true },
  });

  if (!sourceIssue) {
    return NextResponse.json({ error: 'Source issue not found' }, { status: 404 });
  }

  // Check if related issue exists
  const relatedIssue = await db.query.issues.findFirst({
    where: eq(schema.issues.id, relatedIssueId),
    columns: { id: true, identifier: true, title: true, status: true, priority: true },
  });

  if (!relatedIssue) {
    return NextResponse.json({ error: 'Related issue not found' }, { status: 404 });
  }

  // Prevent self-referencing relations
  if (id === relatedIssueId) {
    return NextResponse.json(
      { error: 'Cannot create a relation to the same issue' },
      { status: 400 }
    );
  }

  // For blocked_by, we store it as the inverse (the related issue blocks this one)
  let actualIssueId = id;
  let actualRelatedId = relatedIssueId;
  let actualType = type;

  if (type === 'blocked_by') {
    // Store as: relatedIssue blocks thisIssue
    actualIssueId = relatedIssueId;
    actualRelatedId = id;
    actualType = 'blocks';
  }

  // Check for existing relation
  const existingRelation = await db.query.issueRelationsTable.findFirst({
    where: and(
      eq(schema.issueRelationsTable.issue_id, actualIssueId),
      eq(schema.issueRelationsTable.related_issue_id, actualRelatedId),
      eq(schema.issueRelationsTable.type, actualType)
    ),
    columns: { id: true },
  });

  if (existingRelation) {
    return NextResponse.json(
      { error: 'This relation already exists' },
      { status: 409 }
    );
  }

  // Create the relation
  const relationId = generateId();
  const now = new Date();

  await db.insert(schema.issueRelationsTable).values({
    id: relationId,
    issue_id: actualIssueId,
    related_issue_id: actualRelatedId,
    type: actualType,
    created_at: now,
  });

  const relation = {
    id: relationId,
    issueId: id,
    relatedIssueId: relatedIssueId,
    type: type,
    createdAt: now,
    relatedIssue: {
      id: relatedIssue.id,
      identifier: relatedIssue.identifier,
      title: relatedIssue.title,
      status: relatedIssue.status,
      priority: relatedIssue.priority,
    },
  };

  return NextResponse.json(relation, { status: 201 });
}

// DELETE: Remove a relation
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { searchParams } = new URL(request.url);
  const relationId = searchParams.get('relationId');

  if (!relationId) {
    return NextResponse.json(
      { error: 'relationId query parameter is required' },
      { status: 400 }
    );
  }

  // Check if relation exists and belongs to this issue (either direction)
  const relation = await db.query.issueRelationsTable.findFirst({
    where: and(
      eq(schema.issueRelationsTable.id, relationId),
      or(
        eq(schema.issueRelationsTable.issue_id, id),
        eq(schema.issueRelationsTable.related_issue_id, id)
      )
    ),
    columns: { id: true },
  });

  if (!relation) {
    return NextResponse.json(
      { error: 'Relation not found or does not belong to this issue' },
      { status: 404 }
    );
  }

  await db
    .delete(schema.issueRelationsTable)
    .where(eq(schema.issueRelationsTable.id, relationId));

  return NextResponse.json({ success: true });
}
