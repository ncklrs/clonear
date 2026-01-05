import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET - get single label
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const db = getDb();
    const label = db.prepare('SELECT * FROM labels WHERE id = ?').get(id);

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

    const db = getDb();

    // Check if label exists
    const existing = db.prepare('SELECT * FROM labels WHERE id = ?').get(id);
    if (!existing) {
      return NextResponse.json({ error: 'Label not found' }, { status: 404 });
    }

    // Build update query
    const updates: string[] = [];
    const values: unknown[] = [];

    if (name !== undefined) {
      updates.push('name = ?');
      values.push(name);
    }
    if (color !== undefined) {
      updates.push('color = ?');
      values.push(color);
    }

    if (updates.length === 0) {
      return NextResponse.json(
        { error: 'No fields to update' },
        { status: 400 }
      );
    }

    values.push(id);
    db.prepare(`UPDATE labels SET ${updates.join(', ')} WHERE id = ?`).run(
      ...values
    );

    const label = db.prepare('SELECT * FROM labels WHERE id = ?').get(id);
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
    const db = getDb();

    // Check if label exists
    const existing = db.prepare('SELECT * FROM labels WHERE id = ?').get(id);
    if (!existing) {
      return NextResponse.json({ error: 'Label not found' }, { status: 404 });
    }

    // Remove label from all issues first (issue_labels table)
    db.prepare('DELETE FROM issue_labels WHERE label_id = ?').run(id);

    // Delete the label
    db.prepare('DELETE FROM labels WHERE id = ?').run(id);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting label:', error);
    return NextResponse.json(
      { error: 'Failed to delete label' },
      { status: 500 }
    );
  }
}
