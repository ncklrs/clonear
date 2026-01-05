import { NextRequest, NextResponse } from 'next/server';
import { db, generateId } from '@/lib/db';
import { eq, and, or, like, desc, sql, inArray } from 'drizzle-orm';
import * as schema from '@/lib/db/schema';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  const status = searchParams.get('status');
  const ownerId = searchParams.get('owner_id');
  const search = searchParams.get('search');

  // Build conditions array
  const conditions = [];

  if (status) {
    const statuses = status.split(',');
    conditions.push(inArray(schema.initiatives.status, statuses));
  }

  if (ownerId) {
    conditions.push(eq(schema.initiatives.owner_id, ownerId));
  }

  if (search) {
    const searchTerm = `%${search}%`;
    conditions.push(
      or(
        like(schema.initiatives.name, searchTerm),
        like(schema.initiatives.description, searchTerm)
      )
    );
  }

  const initiatives = await db
    .select({
      id: schema.initiatives.id,
      name: schema.initiatives.name,
      description: schema.initiatives.description,
      color: schema.initiatives.color,
      status: schema.initiatives.status,
      owner_id: schema.initiatives.owner_id,
      created_at: schema.initiatives.created_at,
      updated_at: schema.initiatives.updated_at,
      project_count: sql<number>`(SELECT COUNT(*) FROM projects WHERE initiative_id = ${schema.initiatives.id})`,
      completed_project_count: sql<number>`(SELECT COUNT(*) FROM projects WHERE initiative_id = ${schema.initiatives.id} AND status = 'completed')`,
      owner_name: schema.users.name,
      owner_email: schema.users.email,
    })
    .from(schema.initiatives)
    .leftJoin(schema.users, eq(schema.initiatives.owner_id, schema.users.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(schema.initiatives.created_at));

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
  const body = await request.json();

  const id = generateId();
  const now = new Date();

  await db.insert(schema.initiatives).values({
    id,
    name: body.name,
    description: body.description || null,
    color: body.color || '#6366f1',
    status: body.status || 'active',
    owner_id: body.owner_id || null,
    created_at: now,
    updated_at: now,
  });

  const [initiative] = await db
    .select({
      id: schema.initiatives.id,
      name: schema.initiatives.name,
      description: schema.initiatives.description,
      color: schema.initiatives.color,
      status: schema.initiatives.status,
      owner_id: schema.initiatives.owner_id,
      created_at: schema.initiatives.created_at,
      updated_at: schema.initiatives.updated_at,
      project_count: sql<number>`(SELECT COUNT(*) FROM projects WHERE initiative_id = ${schema.initiatives.id})`,
      completed_project_count: sql<number>`(SELECT COUNT(*) FROM projects WHERE initiative_id = ${schema.initiatives.id} AND status = 'completed')`,
      owner_name: schema.users.name,
      owner_email: schema.users.email,
    })
    .from(schema.initiatives)
    .leftJoin(schema.users, eq(schema.initiatives.owner_id, schema.users.id))
    .where(eq(schema.initiatives.id, id));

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
