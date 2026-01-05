import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { eq } from 'drizzle-orm';
import * as schema from '@/lib/db/schema';

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET - get single label
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const label = await db.query.labels.findFirst({
      where: eq(schema.labels.id, id),
    });

    if (!label) {
      return NextResponse.json({ error: 'Label not found' }, { status: 404 });
    }

    return NextResponse.json(label);
  } catch (error) {
    console.error('Error fetching label:', error);
    return NextResponse.json(
      { error: 'Failed to fetch label' },
      { status: 500 }
    );
  }
}

// PATCH - update label name/color
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { name, color } = body;

    // Check if label exists
    const existing = await db.query.labels.findFirst({
      where: eq(schema.labels.id, id),
    });

    if (!existing) {
      return NextResponse.json({ error: 'Label not found' }, { status: 404 });
    }

    // Build update object
    const updates: Partial<typeof schema.labels.$inferInsert> = {};

    if (name !== undefined) {
      updates.name = name;
    }
    if (color !== undefined) {
      updates.color = color;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: 'No fields to update' },
        { status: 400 }
      );
    }

    const [label] = await db
      .update(schema.labels)
      .set(updates)
      .where(eq(schema.labels.id, id))
      .returning();

    return NextResponse.json(label);
  } catch (error) {
    console.error('Error updating label:', error);
    return NextResponse.json(
      { error: 'Failed to update label' },
      { status: 500 }
    );
  }
}

// DELETE - delete label (remove from issues first)
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    // Check if label exists
    const existing = await db.query.labels.findFirst({
      where: eq(schema.labels.id, id),
    });

    if (!existing) {
      return NextResponse.json({ error: 'Label not found' }, { status: 404 });
    }

    // Remove label from all issues first (issue_labels table)
    await db
      .delete(schema.issueLabels)
      .where(eq(schema.issueLabels.label_id, id));

    // Delete the label
    await db
      .delete(schema.labels)
      .where(eq(schema.labels.id, id));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting label:', error);
    return NextResponse.json(
      { error: 'Failed to delete label' },
      { status: 500 }
    );
  }
}
