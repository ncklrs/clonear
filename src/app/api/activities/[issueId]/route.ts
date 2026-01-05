import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { sql } from 'drizzle-orm';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ issueId: string }> }
) {
  const { issueId } = await params;

  const activities = await db.execute(sql`
    SELECT a.*, u.name as user_name, u.avatar as user_avatar
    FROM activities a
    LEFT JOIN users u ON a.user_id = u.id
    WHERE a.issue_id = ${issueId}
    ORDER BY a.created_at DESC
  `);

  return NextResponse.json(activities);
}
