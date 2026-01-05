import { NextRequest, NextResponse } from 'next/server';
import { db, generateId } from '@/lib/db';
import { eq, desc } from 'drizzle-orm';
import * as schema from '@/lib/db/schema';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: projectId } = await params;

  // Check if project exists
  const project = await db.query.projects.findFirst({
    where: eq(schema.projects.id, projectId),
    columns: { id: true },
  });

  if (!project) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  const documents = await db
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
    .where(eq(schema.projectDocuments.project_id, projectId))
    .orderBy(desc(schema.projectDocuments.updated_at));

  const transformed = documents.map(doc => ({
    id: doc.id,
    projectId: doc.project_id,
    title: doc.title,
    content: doc.content,
    createdBy: doc.created_by,
    createdAt: doc.created_at,
    updatedAt: doc.updated_at,
    creator: doc.created_by ? {
      id: doc.created_by,
      name: doc.creator_name,
      email: doc.creator_email,
    } : null,
  }));

  return NextResponse.json(transformed);
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: projectId } = await params;
  const body = await request.json();

  // Check if project exists
  const project = await db.query.projects.findFirst({
    where: eq(schema.projects.id, projectId),
    columns: { id: true },
  });

  if (!project) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  const id = generateId();
  const now = new Date();
  const title = body.title || 'Untitled';
  const content = body.content || '';
  const createdBy = body.createdBy || null;

  await db.insert(schema.projectDocuments).values({
    id,
    project_id: projectId,
    title,
    content,
    created_by: createdBy,
    created_at: now,
    updated_at: now,
  });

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
    .where(eq(schema.projectDocuments.id, id));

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
  }, { status: 201 });
}
