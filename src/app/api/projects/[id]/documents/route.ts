import { NextRequest, NextResponse } from 'next/server';
import { getDb, generateId } from '@/lib/db';

interface DocumentRow {
  id: string;
  project_id: string;
  title: string;
  content: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  creator_name?: string;
  creator_email?: string;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: projectId } = await params;
  const db = getDb();

  // Check if project exists
  const project = db.prepare('SELECT id FROM projects WHERE id = ?').get(projectId);
  if (!project) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  const documents = db.prepare(`
    SELECT
      pd.*,
      u.name as creator_name,
      u.email as creator_email
    FROM project_documents pd
    LEFT JOIN users u ON pd.created_by = u.id
    WHERE pd.project_id = ?
    ORDER BY pd.updated_at DESC
  `).all(projectId) as DocumentRow[];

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
  const db = getDb();

  // Check if project exists
  const project = db.prepare('SELECT id FROM projects WHERE id = ?').get(projectId);
  if (!project) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  const id = generateId();
  const now = new Date().toISOString();
  const title = body.title || 'Untitled';
  const content = body.content || '';
  const createdBy = body.createdBy || null;

  db.prepare(`
    INSERT INTO project_documents (id, project_id, title, content, created_by, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, projectId, title, content, createdBy, now, now);

  const document = db.prepare(`
    SELECT
      pd.*,
      u.name as creator_name,
      u.email as creator_email
    FROM project_documents pd
    LEFT JOIN users u ON pd.created_by = u.id
    WHERE pd.id = ?
  `).get(id) as DocumentRow;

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
