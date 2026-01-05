import { NextRequest, NextResponse } from 'next/server';
import { getDb, generateId } from '@/lib/db';

export async function GET(request: NextRequest) {
  const db = getDb();
  const searchParams = request.nextUrl.searchParams;

  let query = `
    SELECT
      p.*,
      (SELECT COUNT(*) FROM milestones WHERE project_id = p.id) as milestone_count,
      (SELECT COUNT(*) FROM milestones WHERE project_id = p.id AND completed_at IS NOT NULL) as completed_milestone_count,
      (SELECT COUNT(*) FROM issues WHERE project_id = p.id) as issue_count,
      (SELECT COUNT(*) FROM issues WHERE project_id = p.id AND status = 'done') as completed_issue_count,
      (SELECT COUNT(*) FROM project_documents WHERE project_id = p.id) as document_count,
      i.name as initiative_name,
      i.color as initiative_color,
      u.name as lead_name,
      u.email as lead_email
    FROM projects p
    LEFT JOIN initiatives i ON p.initiative_id = i.id
    LEFT JOIN users u ON p.lead_id = u.id
    WHERE 1=1
  `;
  const params: unknown[] = [];

  const status = searchParams.get('status');
  if (status) {
    const statuses = status.split(',');
    query += ` AND p.status IN (${statuses.map(() => '?').join(',')})`;
    params.push(...statuses);
  }

  const health = searchParams.get('health');
  if (health) {
    const healths = health.split(',');
    query += ` AND p.health IN (${healths.map(() => '?').join(',')})`;
    params.push(...healths);
  }

  const teamId = searchParams.get('team_id');
  if (teamId) {
    query += ` AND p.team_id = ?`;
    params.push(teamId);
  }

  const initiativeId = searchParams.get('initiative_id');
  if (initiativeId) {
    query += ` AND p.initiative_id = ?`;
    params.push(initiativeId);
  }

  const leadId = searchParams.get('lead_id');
  if (leadId) {
    query += ` AND p.lead_id = ?`;
    params.push(leadId);
  }

  const search = searchParams.get('search');
  if (search) {
    query += ` AND (p.name LIKE ? OR p.description LIKE ?)`;
    const searchTerm = `%${search}%`;
    params.push(searchTerm, searchTerm);
  }

  query += ` ORDER BY p.created_at DESC`;

  const projects = db.prepare(query).all(...params) as Array<Record<string, unknown>>;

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
  const db = getDb();
  const body = await request.json();

  const id = generateId();
  const now = new Date().toISOString();

  // Default team_id to the first team
  const team = db.prepare('SELECT id FROM teams LIMIT 1').get() as { id: string } | undefined;
  const teamId = body.team_id || team?.id;

  db.prepare(`
    INSERT INTO projects (
      id, name, description, icon, color, status, start_date, target_date,
      health, progress, lead_id, team_id, initiative_id, created_at, updated_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    body.name,
    body.description || null,
    body.icon || null,
    body.color || '#6366f1',
    body.status || 'planned',
    body.start_date || null,
    body.target_date || null,
    body.health || 'on_track',
    body.progress || 0,
    body.lead_id || null,
    teamId,
    body.initiative_id || null,
    now,
    now
  );

  const project = db.prepare(`
    SELECT
      p.*,
      (SELECT COUNT(*) FROM milestones WHERE project_id = p.id) as milestone_count,
      (SELECT COUNT(*) FROM milestones WHERE project_id = p.id AND completed_at IS NOT NULL) as completed_milestone_count,
      (SELECT COUNT(*) FROM issues WHERE project_id = p.id) as issue_count,
      (SELECT COUNT(*) FROM issues WHERE project_id = p.id AND status = 'done') as completed_issue_count,
      (SELECT COUNT(*) FROM project_documents WHERE project_id = p.id) as document_count,
      i.name as initiative_name,
      i.color as initiative_color,
      u.name as lead_name,
      u.email as lead_email
    FROM projects p
    LEFT JOIN initiatives i ON p.initiative_id = i.id
    LEFT JOIN users u ON p.lead_id = u.id
    WHERE p.id = ?
  `).get(id) as Record<string, unknown>;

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
