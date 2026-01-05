import { NextRequest, NextResponse } from 'next/server';
import { db, generateId } from '@/lib/db';
import { eq, asc, sql } from 'drizzle-orm';
import * as schema from '@/lib/db/schema';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const [project] = await db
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
      document_count: sql<number>`(SELECT COUNT(*) FROM project_documents WHERE project_id = ${schema.projects.id})`,
      initiative_name: schema.initiatives.name,
      initiative_color: schema.initiatives.color,
      lead_name: schema.users.name,
      lead_email: schema.users.email,
    })
    .from(schema.projects)
    .leftJoin(schema.initiatives, eq(schema.projects.initiative_id, schema.initiatives.id))
    .leftJoin(schema.users, eq(schema.projects.lead_id, schema.users.id))
    .where(eq(schema.projects.id, id));

  if (!project) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  // Get milestones for the project
  const milestones = await db
    .select()
    .from(schema.milestones)
    .where(eq(schema.milestones.project_id, id))
    .orderBy(asc(schema.milestones.sort_order), asc(schema.milestones.target_date));

  // Get dependencies (projects this project depends on)
  const dependencies = await db
    .select({
      id: schema.projectDependencies.id,
      project_id: schema.projectDependencies.project_id,
      depends_on_id: schema.projectDependencies.depends_on_id,
      created_at: schema.projectDependencies.created_at,
      depends_on_name: schema.projects.name,
      depends_on_status: schema.projects.status,
      depends_on_color: schema.projects.color,
    })
    .from(schema.projectDependencies)
    .innerJoin(schema.projects, eq(schema.projectDependencies.depends_on_id, schema.projects.id))
    .where(eq(schema.projectDependencies.project_id, id));

  // Get dependents (projects that depend on this project)
  const dependents = await db
    .select({
      id: schema.projectDependencies.id,
      project_id: schema.projectDependencies.project_id,
      depends_on_id: schema.projectDependencies.depends_on_id,
      created_at: schema.projectDependencies.created_at,
      project_name: schema.projects.name,
      project_status: schema.projects.status,
      project_color: schema.projects.color,
    })
    .from(schema.projectDependencies)
    .innerJoin(schema.projects, eq(schema.projectDependencies.project_id, schema.projects.id))
    .where(eq(schema.projectDependencies.depends_on_id, id));

  const transformed = {
    ...project,
    initiative: project.initiative_id ? {
      id: project.initiative_id,
      name: project.initiative_name,
      color: project.initiative_color,
    } : null,
    lead: project.lead_id ? {
      id: project.lead_id,
      name: project.lead_name,
      email: project.lead_email,
    } : null,
    milestones,
    dependencies: dependencies.map(dep => ({
      id: dep.id,
      depends_on_id: dep.depends_on_id,
      depends_on_name: dep.depends_on_name,
      depends_on_status: dep.depends_on_status,
      depends_on_color: dep.depends_on_color,
    })),
    dependents: dependents.map(dep => ({
      id: dep.id,
      project_id: dep.project_id,
      project_name: dep.project_name,
      project_status: dep.project_status,
      project_color: dep.project_color,
    })),
  };

  return NextResponse.json(transformed);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();

  const current = await db.query.projects.findFirst({
    where: eq(schema.projects.id, id),
  });

  if (!current) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  const updateData: Partial<typeof schema.projects.$inferInsert> = {};

  if (body.name !== undefined) updateData.name = body.name;
  if (body.description !== undefined) updateData.description = body.description;
  if (body.icon !== undefined) updateData.icon = body.icon;
  if (body.color !== undefined) updateData.color = body.color;
  if (body.status !== undefined) updateData.status = body.status;
  if (body.health !== undefined) updateData.health = body.health;
  if (body.progress !== undefined) updateData.progress = body.progress;
  if ('start_date' in body) updateData.start_date = body.start_date || null;
  if ('target_date' in body) updateData.target_date = body.target_date || null;
  if ('lead_id' in body) updateData.lead_id = body.lead_id || null;
  if ('team_id' in body) updateData.team_id = body.team_id || null;
  if ('initiative_id' in body) updateData.initiative_id = body.initiative_id || null;

  if (Object.keys(updateData).length > 0) {
    updateData.updated_at = new Date();
    await db.update(schema.projects).set(updateData).where(eq(schema.projects.id, id));
  }

  // Handle dependencies update if provided
  if (body.dependencies !== undefined && Array.isArray(body.dependencies)) {
    // Remove existing dependencies
    await db.delete(schema.projectDependencies).where(eq(schema.projectDependencies.project_id, id));

    // Add new dependencies
    for (const depId of body.dependencies) {
      const depEntryId = generateId();
      await db.insert(schema.projectDependencies).values({
        id: depEntryId,
        project_id: id,
        depends_on_id: depId,
      });
    }
  }

  const [project] = await db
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
      document_count: sql<number>`(SELECT COUNT(*) FROM project_documents WHERE project_id = ${schema.projects.id})`,
      initiative_name: schema.initiatives.name,
      initiative_color: schema.initiatives.color,
      lead_name: schema.users.name,
      lead_email: schema.users.email,
    })
    .from(schema.projects)
    .leftJoin(schema.initiatives, eq(schema.projects.initiative_id, schema.initiatives.id))
    .leftJoin(schema.users, eq(schema.projects.lead_id, schema.users.id))
    .where(eq(schema.projects.id, id));

  const transformed = {
    ...project,
    initiative: project.initiative_id ? {
      id: project.initiative_id,
      name: project.initiative_name,
      color: project.initiative_color,
    } : null,
    lead: project.lead_id ? {
      id: project.lead_id,
      name: project.lead_name,
      email: project.lead_email,
    } : null,
  };

  return NextResponse.json(transformed);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  // Check if project exists
  const project = await db.query.projects.findFirst({
    where: eq(schema.projects.id, id),
    columns: { id: true },
  });

  if (!project) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  // Remove project assignment from issues before deleting
  await db.update(schema.issues).set({ project_id: null }).where(eq(schema.issues.project_id, id));

  // Milestones and dependencies will be cascade deleted
  await db.delete(schema.projects).where(eq(schema.projects.id, id));

  return NextResponse.json({ success: true });
}
