export type User = {
  id: string;
  email: string;
  role: string;
  roleLabel: string;
  displayName: string;
  phone: string;
  createdAt: string;
};
export type Credentials = { email: string; password: string };
export type Registration = Credentials & {
  displayName: string;
  phone: string;
  role: string;
};
