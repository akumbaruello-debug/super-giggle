export interface TestUser {
  email: string;
  password: string;
  role?: 'ADMIN' | 'USER';
  status?: 'ACTIVE' | 'BANNED' | 'PENDING_INVITATION' | 'DELETED';
  full_name?: string;
  division_id?: string;
}

export const testUsers: Record<string, TestUser> = {
  admin: {
    email: 'admin@test.com',
    password: 'AdminPass123!',
    role: 'ADMIN',
    status: 'ACTIVE',
    full_name: 'Test Admin User',
  },
  regularUser: {
    email: 'user@test.com',
    password: 'UserPass123!',
    role: 'USER',
    status: 'ACTIVE',
    full_name: 'Test Regular User',
  },
  bannedUser: {
    email: 'banned@test.com',
    password: 'BannedPass123!',
    role: 'USER',
    status: 'BANNED',
    full_name: 'Test Banned User',
  },
  pendingUser: {
    email: 'pending@test.com',
    password: 'PendingPass123!',
    role: 'USER',
    status: 'PENDING_INVITATION',
    full_name: 'Test Pending User',
  },
  deletedUser: {
    email: 'deleted@test.com',
    password: 'DeletedPass123!',
    role: 'USER',
    status: 'DELETED',
    full_name: 'Test Deleted User',
  },
};

export function getTestUser(type: keyof typeof testUsers): TestUser {
  return { ...testUsers[type] };
}

export function getAllTestUserEmails(): string[] {
  return Object.values(testUsers).map(user => user.email);
}