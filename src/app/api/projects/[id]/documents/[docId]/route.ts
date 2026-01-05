import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { eq, and } from 'drizzle-orm';
import * as schema from '@/lib/db/schema';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; docId: string }> }
) {
  const { id: projectId, docId } = await params;

  const [document] = await db
    .select({
      id: schema.projectDocuments.id,
      project_id: schema.projectDocuments.project_id,
      title: schema.projectDocuments.title,
      content: schema.projectDocuments.content,
      created_by: schema.projectDocuments.created_by,
      created_at: schema.projectDocuments.created_at,
      updated_at: schema.projectDocuments.updated_at,
      creator_name: schema.users.name,
      creator_email: schema.users.email,
    })
    .from(schema.projectDocuments)
    .leftJoin(schema.users, eq(schema.projectDocuments.created_by, schema.users.id))
    .where(and(
      eq(schema.projectDocuments.id, docId),
      eq(schema.projectDocuments.project_id, projectId)
    ));

  if (!document) {
    return NextResponse.json({ error: 'Document not found' }, { status: 404 });
  }

  return NextResponse.json({
    id: document.id,
    projectId: document.project_id,
    title: document.title,
    content: document.content,
    createdBy: document.created_by,
    createdAt: document.created_at,
    updatedAt: document.updated_at,
    creator: document.created_by ? {
      id: document.created_by,
      name: document.creator_name,
      email: document.creator_email,
    } : null,
  });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; docId: string }> }
) {
  const { id: projectId, docId } = await params;
  const body = await request.json();

  // Check if document exists
  const existing = await db.query.projectDocuments.findFirst({
    where: and(
      eq(schema.projectDocuments.id, docId),
      eq(schema.projectDocuments.project_id, projectId)
    ),
    columns: { id: true },
  });

  if (!existing) {
    return NextResponse.json({ error: 'Document not found' }, { status: 404 });
  }

  const updateData: Partial<typeof schema.projectDocuments.$inferInsert> = {};

  if (body.title !== undefined) updateData.title = body.title;
  if (body.content !== undefined) updateData.content = body.content;

  if (Object.keys(updateData).length > 0) {
    updateData.updated_at = new Date();
    await db.update(schema.projectDocuments).set(updateData).where(eq(schema.projectDocuments.id, docId));
  }

  const [document] = await db
    .select({
      id: schema.projectDocuments.id,
      project_id: schema.projectDocuments.project_id,
      title: schema.projectDocuments.title,
      content: schema.projectDocuments.content,
      created_by: schema.projectDocuments.created_by,
      created_at: schema.projectDocuments.created_at,
      updated_at: schema.projectDocuments.updated_at,
      creator_name: schema.users.name,
      creator_email: schema.users.email,
    })
    .from(schema.projectDocuments)
    .leftJoin(schema.users, eq(schema.projectDocuments.created_by, schema.users.id))
    .where(eq(schema.projectDocuments.id, docId));

  return NextResponse.json({
    id: document.id,
    projectId: document.project_id,
    title: document.title,
    content: document.content,
    createdBy: document.created_by,
    createdAt: document.created_at,
    updatedAt: document.updated_at,
    creator: document.created_by ? {
      id: document.created_by,
      name: document.creator_name,
      email: document.creator_email,
    } : null,
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; docId: string }> }
) {
  const { id: projectId, docId } = await params;

  // Check if document exists
  const document = await db.query.projectDocuments.findFirst({
    where: and(
      eq(schema.projectDocuments.id, docId),
      eq(schema.projectDocuments.project_id, projectId)
    ),
    columns: { id: true },
  });

  if (!document) {
    return NextResponse.json({ error: 'Document not found' }, { status: 404 });
  }

  await db.delete(schema.projectDocuments).where(eq(schema.projectDocuments.id, docId));

  return NextResponse.json({ success: true });
}
