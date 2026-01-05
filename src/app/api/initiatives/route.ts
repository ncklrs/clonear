import { NextRequest, NextResponse } from 'next/server';
import { getDb, generateId } from '@/lib/db';

export async function GET(request: NextRequest) {
  const db = getDb();
  const searchParams = request.nextUrl.searchParams;

  let query = `
    SELECT
      i.*,
      (SELECT COUNT(*) FROM projects WHERE initiative_id = i.id) as project_count,
      (SELECT COUNT(*) FROM projects WHERE initiative_id = i.id AND status = 'completed') as completed_project_count,
      u.name as owner_name,
      u.email as owner_email
    FROM initiatives i
    LEFT JOIN users u ON i.owner_id = u.id
    WHERE 1=1
  `;
  const params: unknown[] = [];

  const status = searchParams.get('status');
  if (status) {
    const statuses = status.split(',');
    query += ` AND i.status IN (${statuses.map(() => '?').join(',')})`;
    params.push(...statuses);
  }

  const ownerId = searchParams.get('owner_id');
  if (ownerId) {
    query += ` AND i.owner_id = ?`;
    params.push(ownerId);
  }

  const search = searchParams.get('search');
  if (search) {
    query += ` AND (i.name LIKE ? OR i.description LIKE ?)`;
    const searchTerm = `%${search}%`;
    params.push(searchTerm, searchTerm);
  }

  query += ` ORDER BY i.created_at DESC`;

  const initiatives = db.prepare(query).all(...params) as Array<Record<string, unknown>>;

  const transformed = initiatives.map(initiative => ({
    ...initiative,
    owner: initiative.owner_id ? {
      id: initiative.owner_id,
      name: initiative.owner_name,
      email: initiative.owner_email,
    } : null,
  }));

  return NextResponse.json(transformed);
}

export async function POST(request: NextRequest) {
  const db = getDb();
  const body = await request.json();

  const id = generateId();
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO initiatives (
      id, name, description, color, status, owner_id, created_at, updated_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    body.name,
    body.description || null,
    body.color || '#6366f1',
    body.status || 'active',
    body.owner_id || null,
    now,
    now
  );

  const initiative = db.prepare(`
    SELECT
      i.*,
      (SELECT COUNT(*) FROM projects WHERE initiative_id = i.id) as project_count,
      (SELECT COUNT(*) FROM projects WHERE initiative_id = i.id AND status = 'completed') as completed_project_count,
      u.name as owner_name,
      u.email as owner_email
    FROM initiatives i
    LEFT JOIN users u ON i.owner_id = u.id
    WHERE i.id = ?
  `).get(id) as Record<string, unknown>;

  const transformed = {
    ...initiative,
    owner: initiative.owner_id ? {
      id: initiative.owner_id,
      name: initiative.owner_name,
      email: initiative.owner_email,
    } : null,
  };

  return NextResponse.json(transformed, { status: 201 });
}
