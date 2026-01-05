import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { eq, sql } from 'drizzle-orm';
import * as schema from './schema';

const connectionString = process.env.DATABASE_URL!;
const client = postgres(connectionString);
export const db = drizzle(client, { schema });

export function generateId(): string {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

export async function getNextIdentifier(teamId: string): Promise<string> {
  const team = await db.query.teams.findFirst({
    where: eq(schema.teams.id, teamId),
    columns: { key: true }
  });

  if (!team) throw new Error('Team not found');

  const [result] = await db
    .update(schema.issueCounters)
    .set({ counter: sql`${schema.issueCounters.counter} + 1` })
    .where(eq(schema.issueCounters.team_id, teamId))
    .returning({ counter: schema.issueCounters.counter });

  return `${team.key}-${result.counter}`;
}
