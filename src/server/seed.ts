import { sql } from "./db.ts";

// Staging only: resets demo data to a known state on every start. Fake data, never a copy of prod.
export async function seed(): Promise<void> {
  await sql.begin(async (tx) => {
    await tx`delete from greetings`;
    await tx`insert into greetings (message) values
      ('Hello from staging. This data is reset on every deploy.')`;
  });
}
