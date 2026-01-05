import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { eq, sql } from 'drizzle-orm';
import * as schema from '@/lib/db/schema';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const [cycle] = await db
    .select({
      id: schema.cycles.id,
      name: schema.cycles.name,
      description: schema.cycles.description,
      start_date: schema.cycles.start_date,
      end_date: schema.cycles.end_date,
      status: schema.cycles.status,
      team_id: schema.cycles.team_id,
      created_at: schema.cycles.created_at,
      updated_at: schema.cycles.updated_at,
      issue_count: sql<number>`(SELECT COUNT(*) FROM issues WHERE cycle_id = ${schema.cycles.id})`,
      completed_count: sql<number>`(SELECT COUNT(*) FROM issues WHERE cycle_id = ${schema.cycles.id} AND status = 'done')`,
    })
    .from(schema.cycles)
    .where(eq(schema.cycles.id, id));

  if (!cycle) {
    return NextResponse.json({ error: 'Cycle not found' }, { status: 404 });
  }

  return NextResponse.json(cycle);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();

  const updateData: Partial<typeof schema.cycles.$inferInsert> = {};

  if (body.name !== undefined) updateData.name = body.name;
  if (body.description !== undefined) updateData.description = body.description;
  if (body.start_date !== undefined) updateData.start_date = body.start_date;
  if (body.end_date !== undefined) updateData.end_date = body.end_date;
  if (body.status !== undefined) updateData.status = body.status;

  if (Object.keys(updateData).length > 0) {
    updateData.updated_at = new Date();
    await db.update(schema.cycles).set(updateData).where(eq(schema.cycles.id, id));
  }

  const [cycle] = await db
    .select({
      id: schema.cycles.id,
      name: schema.cycles.name,
      description: schema.cycles.description,
      start_date: schema.cycles.start_date,
      end_date: schema.cycles.end_date,
      status: schema.cycles.status,
      team_id: schema.cycles.team_id,
      created_at: schema.cycles.created_at,
      updated_at: schema.cycles.updated_at,
      issue_count: sql<number>`(SELECT COUNT(*) FROM issues WHERE cycle_id = ${schema.cycles.id})`,
      completed_count: sql<number>`(SELECT COUNT(*) FROM issues WHERE cycle_id = ${schema.cycles.id} AND status = 'done')`,
    })
    .from(schema.cycles)
    .where(eq(schema.cycles.id, id));

  return NextResponse.json(cycle);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  // Remove cycle assignment from issues before deleting
  await db.update(schema.issues).set({ cycle_id: null }).where(eq(schema.issues.cycle_id, id));
  await db.delete(schema.cycles).where(eq(schema.cycles.id, id));

  return NextResponse.json({ success: true });
}
