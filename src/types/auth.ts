export type AuthUser = {
  id: string;
  email: string;
  name: string | null;
};

export type AuthSession = {
  user: AuthUser;
  expires: string;
};

export type LoginFormValues = {
  email: string;
  password: string;
  callbackUrl?: string;
};

export type RegisterFormValues = {
  name?: string;
  email: string;
  password: string;
  confirmPassword: string;
};

export type RegisterResult = {
  user: AuthUser;
};
