import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ issueId: string }> }
) {
  const { issueId } = await params;
  const db = getDb();

  const activities = db
    .prepare(
      `SELECT a.*, u.name as user_name, u.avatar as user_avatar
       FROM activities a
       LEFT JOIN users u ON a.user_id = u.id
       WHERE a.issue_id = ?
       ORDER BY a.created_at DESC`
    )
    .all(issueId);

  return NextResponse.json(activities);
}
