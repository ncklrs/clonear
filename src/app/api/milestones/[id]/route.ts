import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { eq } from 'drizzle-orm';
import * as schema from '@/lib/db/schema';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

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

  if (!milestone) {
    return NextResponse.json({ error: 'Milestone not found' }, { status: 404 });
  }

  const transformed = {
    ...milestone,
    project: milestone.project_id ? {
      id: milestone.project_id,
      name: milestone.project_name,
      color: milestone.project_color,
    } : null,
  };

  return NextResponse.json(transformed);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();

  const current = await db.query.milestones.findFirst({
    where: eq(schema.milestones.id, id),
  });

  if (!current) {
    return NextResponse.json({ error: 'Milestone not found' }, { status: 404 });
  }

  const updateData: Partial<typeof schema.milestones.$inferInsert> = {};

  if (body.name !== undefined) updateData.name = body.name;
  if (body.description !== undefined) updateData.description = body.description;
  if ('target_date' in body) updateData.target_date = body.target_date || null;
  if ('completed_at' in body) updateData.completed_at = body.completed_at || null;
  if (body.sort_order !== undefined) updateData.sort_order = body.sort_order;

  if ('project_id' in body) {
    // Verify the project exists if changing
    if (body.project_id) {
      const project = await db.query.projects.findFirst({
        where: eq(schema.projects.id, body.project_id),
        columns: { id: true },
      });
      if (!project) {
        return NextResponse.json({ error: 'Project not found' }, { status: 404 });
      }
    }
    updateData.project_id = body.project_id;
  }

  if (Object.keys(updateData).length > 0) {
    updateData.updated_at = new Date();
    await db.update(schema.milestones).set(updateData).where(eq(schema.milestones.id, id));
  }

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

  return NextResponse.json(transformed);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const milestone = await db.query.milestones.findFirst({
    where: eq(schema.milestones.id, id),
    columns: { id: true },
  });

  if (!milestone) {
    return NextResponse.json({ error: 'Milestone not found' }, { status: 404 });
  }

  await db.delete(schema.milestones).where(eq(schema.milestones.id, id));

  return NextResponse.json({ success: true });
}
