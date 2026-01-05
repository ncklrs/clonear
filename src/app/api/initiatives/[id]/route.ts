import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { eq, desc, sql } from 'drizzle-orm';
import * as schema from '@/lib/db/schema';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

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

  if (!initiative) {
    return NextResponse.json({ error: 'Initiative not found' }, { status: 404 });
  }

  // Get all projects belonging to this initiative
  const projects = await db
    .select({
      id: schema.projects.id,
      name: schema.projects.name,
      description: schema.projects.description,
      icon: schema.projects.icon,
      color: schema.projects.color,
      status: schema.projects.status,
      start_date: schema.projects.start_date,
      target_date: schema.projects.target_date,
      health: schema.projects.health,
      progress: schema.projects.progress,
      lead_id: schema.projects.lead_id,
      team_id: schema.projects.team_id,
      initiative_id: schema.projects.initiative_id,
      created_at: schema.projects.created_at,
      updated_at: schema.projects.updated_at,
      milestone_count: sql<number>`(SELECT COUNT(*) FROM milestones WHERE project_id = ${schema.projects.id})`,
      completed_milestone_count: sql<number>`(SELECT COUNT(*) FROM milestones WHERE project_id = ${schema.projects.id} AND completed_at IS NOT NULL)`,
      issue_count: sql<number>`(SELECT COUNT(*) FROM issues WHERE project_id = ${schema.projects.id})`,
      completed_issue_count: sql<number>`(SELECT COUNT(*) FROM issues WHERE project_id = ${schema.projects.id} AND status = 'done')`,
      lead_name: schema.users.name,
      lead_email: schema.users.email,
    })
    .from(schema.projects)
    .leftJoin(schema.users, eq(schema.projects.lead_id, schema.users.id))
    .where(eq(schema.projects.initiative_id, id))
    .orderBy(desc(schema.projects.created_at));

  const transformedProjects = projects.map(project => ({
    ...project,
    lead: project.lead_id ? {
      id: project.lead_id,
      name: project.lead_name,
      email: project.lead_email,
    } : null,
  }));

  const transformed = {
    ...initiative,
    owner: initiative.owner_id ? {
      id: initiative.owner_id,
      name: initiative.owner_name,
      email: initiative.owner_email,
    } : null,
    projects: transformedProjects,
  };

  return NextResponse.json(transformed);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();

  const current = await db.query.initiatives.findFirst({
    where: eq(schema.initiatives.id, id),
  });

  if (!current) {
    return NextResponse.json({ error: 'Initiative not found' }, { status: 404 });
  }

  const updateData: Partial<typeof schema.initiatives.$inferInsert> = {};

  if (body.name !== undefined) updateData.name = body.name;
  if (body.description !== undefined) updateData.description = body.description;
  if (body.color !== undefined) updateData.color = body.color;
  if (body.status !== undefined) updateData.status = body.status;
  if ('owner_id' in body) updateData.owner_id = body.owner_id || null;

  if (Object.keys(updateData).length > 0) {
    updateData.updated_at = new Date();
    await db.update(schema.initiatives).set(updateData).where(eq(schema.initiatives.id, id));
  }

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

  return NextResponse.json(transformed);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const initiative = await db.query.initiatives.findFirst({
    where: eq(schema.initiatives.id, id),
    columns: { id: true },
  });

  if (!initiative) {
    return NextResponse.json({ error: 'Initiative not found' }, { status: 404 });
  }

  // Remove initiative assignment from projects before deleting
  await db.update(schema.projects).set({ initiative_id: null }).where(eq(schema.projects.initiative_id, id));

  await db.delete(schema.initiatives).where(eq(schema.initiatives.id, id));

  return NextResponse.json({ success: true });
}
