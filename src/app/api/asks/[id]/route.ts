import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { eq } from 'drizzle-orm';
import * as schema from '@/lib/db/schema';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const ask = await db.query.asks.findFirst({
    where: eq(schema.asks.id, id),
  });

  if (!ask) {
    return NextResponse.json({ error: 'Ask not found' }, { status: 404 });
  }

  return NextResponse.json(ask);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();

  const updateData: Partial<{
    title: string;
    description: string | null;
    status: string;
    priority: string;
    snoozed_until: string | null;
    issue_id: string | null;
    updated_at: Date;
  }> = {
    updated_at: new Date(),
  };

  if (body.title !== undefined) {
    updateData.title = body.title;
  }
  if (body.description !== undefined) {
    updateData.description = body.description;
  }
  if (body.status !== undefined) {
    updateData.status = body.status;
  }
  if (body.priority !== undefined) {
    updateData.priority = body.priority;
  }
  if (body.snoozed_until !== undefined) {
    updateData.snoozed_until = body.snoozed_until;
  }
  if (body.issue_id !== undefined) {
    updateData.issue_id = body.issue_id;
  }

  const [updated] = await db
    .update(schema.asks)
    .set(updateData)
    .where(eq(schema.asks.id, id))
    .returning();

  return NextResponse.json(updated);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  await db.delete(schema.asks).where(eq(schema.asks.id, id));

  return NextResponse.json({ success: true });
}
