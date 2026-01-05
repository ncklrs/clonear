import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const db = getDb();
  const { id } = await params;

  db.prepare('DELETE FROM ask_channels WHERE id = ?').run(id);

  return NextResponse.json({ success: true });
}
