export type UserRole = 'ADMIN' | 'USER';

export type User = {
  id: string;
  role: UserRole;
  full_name: string;
  email: string;
  division_id?: string;
  status?: string;
};
