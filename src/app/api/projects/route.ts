import { NextRequest, NextResponse } from 'next/server';
import { db, generateId } from '@/lib/db';
import { eq, and, or, like, desc, sql, inArray } from 'drizzle-orm';
import * as schema from '@/lib/db/schema';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  const status = searchParams.get('status');
  const health = searchParams.get('health');
  const teamId = searchParams.get('team_id');
  const initiativeId = searchParams.get('initiative_id');
  const leadId = searchParams.get('lead_id');
  const search = searchParams.get('search');

  // Build conditions array
  const conditions = [];

  if (status) {
    const statuses = status.split(',');
    conditions.push(inArray(schema.projects.status, statuses));
  }

  if (health) {
    const healths = health.split(',');
    conditions.push(inArray(schema.projects.health, healths));
  }

  if (teamId) {
    conditions.push(eq(schema.projects.team_id, teamId));
  }

  if (initiativeId) {
    conditions.push(eq(schema.projects.initiative_id, initiativeId));
  }

  if (leadId) {
    conditions.push(eq(schema.projects.lead_id, leadId));
  }

  if (search) {
    const searchTerm = `%${search}%`;
    conditions.push(
      or(
        like(schema.projects.name, searchTerm),
        like(schema.projects.description, searchTerm)
      )
    );
  }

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
      document_count: sql<number>`(SELECT COUNT(*) FROM project_documents WHERE project_id = ${schema.projects.id})`,
      initiative_name: schema.initiatives.name,
      initiative_color: schema.initiatives.color,
      lead_name: schema.users.name,
      lead_email: schema.users.email,
    })
    .from(schema.projects)
    .leftJoin(schema.initiatives, eq(schema.projects.initiative_id, schema.initiatives.id))
    .leftJoin(schema.users, eq(schema.projects.lead_id, schema.users.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(schema.projects.created_at));

  const transformed = projects.map(project => ({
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
  }));

  return NextResponse.json(transformed);
}

export async function POST(request: NextRequest) {
  const body = await request.json();

  const id = generateId();
  const now = new Date();

  // Default team_id to the first team
  const team = await db.query.teams.findFirst({
    columns: { id: true }
  });
  const teamId = body.team_id || team?.id;

  const [inserted] = await db.insert(schema.projects).values({
    id,
    name: body.name,
    description: body.description || null,
    icon: body.icon || null,
    color: body.color || '#6366f1',
    status: body.status || 'planned',
    start_date: body.start_date || null,
    target_date: body.target_date || null,
    health: body.health || 'on_track',
    progress: body.progress || 0,
    lead_id: body.lead_id || null,
    team_id: teamId,
    initiative_id: body.initiative_id || null,
    created_at: now,
    updated_at: now,
  }).returning();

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

  return NextResponse.json(transformed, { status: 201 });
}
