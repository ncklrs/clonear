import { NextRequest, NextResponse } from 'next/server';
import { db, generateId } from '@/lib/db';
import { eq, asc, isNotNull, isNull, sql } from 'drizzle-orm';
import * as schema from '@/lib/db/schema';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  const projectId = searchParams.get('project_id');
  const completed = searchParams.get('completed');

  // Build conditions
  const conditions = [];

  if (projectId) {
    conditions.push(eq(schema.milestones.project_id, projectId));
  }

  if (completed === 'true') {
    conditions.push(isNotNull(schema.milestones.completed_at));
  } else if (completed === 'false') {
    conditions.push(isNull(schema.milestones.completed_at));
  }

  const milestones = await db
    .select({
      id: schema.milestones.id,
      project_id: schema.milestones.project_id,
      name: schema.milestones.name,
      description: schema.milestones.description,
      target_date: schema.milestones.target_date,
      completed_at: schema.milestones.completed_at,
      sort_order: schema.milestones.sort_order,
      created_at: schema.milestones.created_at,
      updated_at: schema.milestones.updated_at,
      project_name: schema.projects.name,
      project_color: schema.projects.color,
    })
    .from(schema.milestones)
    .leftJoin(schema.projects, eq(schema.milestones.project_id, schema.projects.id))
    .where(conditions.length > 0 ? sql`${sql.join(conditions, sql` AND `)}` : undefined)
    .orderBy(asc(schema.milestones.sort_order), asc(schema.milestones.target_date));

  const transformed = milestones.map(milestone => ({
    ...milestone,
    project: milestone.project_id ? {
      id: milestone.project_id,
      name: milestone.project_name,
      color: milestone.project_color,
    } : null,
  }));

  return NextResponse.json(transformed);
}

export async function POST(request: NextRequest) {
  const body = await request.json();

  if (!body.project_id) {
    return NextResponse.json({ error: 'project_id is required' }, { status: 400 });
  }

  // Verify the project exists
  const project = await db.query.projects.findFirst({
    where: eq(schema.projects.id, body.project_id),
    columns: { id: true },
  });

  if (!project) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  const id = generateId();
  const now = new Date();

  // Get the max sort order for this project
  const [maxOrderResult] = await db
    .select({ max: sql<number>`MAX(${schema.milestones.sort_order})` })
    .from(schema.milestones)
    .where(eq(schema.milestones.project_id, body.project_id));

  const maxOrder = maxOrderResult?.max ?? -1;
  const sortOrder = body.sort_order ?? (maxOrder + 1);

  await db.insert(schema.milestones).values({
    id,
    project_id: body.project_id,
    name: body.name,
    description: body.description || null,
    target_date: body.target_date || null,
    completed_at: body.completed_at || null,
    sort_order: sortOrder,
    created_at: now,
    updated_at: now,
  });

  const [milestone] = await db
    .select({
      id: schema.milestones.id,
      project_id: schema.milestones.project_id,
      name: schema.milestones.name,
      description: schema.milestones.description,
      target_date: schema.milestones.target_date,
      completed_at: schema.milestones.completed_at,
      sort_order: schema.milestones.sort_order,
      created_at: schema.milestones.created_at,
      updated_at: schema.milestones.updated_at,
      project_name: schema.projects.name,
      project_color: schema.projects.color,
    })
    .from(schema.milestones)
    .leftJoin(schema.projects, eq(schema.milestones.project_id, schema.projects.id))
    .where(eq(schema.milestones.id, id));

  const transformed = {
    ...milestone,
    project: milestone.project_id ? {
      id: milestone.project_id,
      name: milestone.project_name,
      color: milestone.project_color,
    } : null,
  };

  return NextResponse.json(transformed, { status: 201 });
}
