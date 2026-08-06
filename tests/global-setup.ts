import { testUsers } from './e2e/fixtures/test-users';
import { createTestUser, deleteTestUsersByEmails } from './e2e/helpers/database.helper';

export default async function globalSetup() {
  await deleteTestUsersByEmails(Object.values(testUsers).map(u => u.email));

  for (const user of Object.values(testUsers)) {
    try {
      await createTestUser(user);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (msg.includes('duplicate')) continue;

      console.error(`Error while seeding ${user.email}:`, e);
    }
  }
}
