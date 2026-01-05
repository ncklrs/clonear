import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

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
  { params }: { params: Promise<{ id: string; docId: string }> }
) {
  const { id: projectId, docId } = await params;
  const db = getDb();

  const document = db.prepare(`
    SELECT
      pd.*,
      u.name as creator_name,
      u.email as creator_email
    FROM project_documents pd
    LEFT JOIN users u ON pd.created_by = u.id
    WHERE pd.id = ? AND pd.project_id = ?
  `).get(docId, projectId) as DocumentRow | undefined;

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
  const db = getDb();

  // Check if document exists
  const existing = db.prepare(
    'SELECT id FROM project_documents WHERE id = ? AND project_id = ?'
  ).get(docId, projectId);

  if (!existing) {
    return NextResponse.json({ error: 'Document not found' }, { status: 404 });
  }

  const updates: string[] = [];
  const updateParams: unknown[] = [];

  if (body.title !== undefined) {
    updates.push('title = ?');
    updateParams.push(body.title);
  }
  if (body.content !== undefined) {
    updates.push('content = ?');
    updateParams.push(body.content);
  }

  if (updates.length > 0) {
    updates.push('updated_at = ?');
    updateParams.push(new Date().toISOString());
    updateParams.push(docId);

    db.prepare(`UPDATE project_documents SET ${updates.join(', ')} WHERE id = ?`).run(...updateParams);
  }

  const document = db.prepare(`
    SELECT
      pd.*,
      u.name as creator_name,
      u.email as creator_email
    FROM project_documents pd
    LEFT JOIN users u ON pd.created_by = u.id
    WHERE pd.id = ?
  `).get(docId) as DocumentRow;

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
  const db = getDb();

  // Check if document exists
  const document = db.prepare(
    'SELECT id FROM project_documents WHERE id = ? AND project_id = ?'
  ).get(docId, projectId);

  if (!document) {
    return NextResponse.json({ error: 'Document not found' }, { status: 404 });
  }

  db.prepare('DELETE FROM project_documents WHERE id = ?').run(docId);

  return NextResponse.json({ success: true });
}
