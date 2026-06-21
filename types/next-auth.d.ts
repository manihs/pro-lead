import "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      role: string;
      mustResetPassword: boolean;
      isSuperAdmin: boolean;
      organizationId: string | null;
      organizationName: string | null;
    };
  }

  interface User {
    id: string;
    role: string;
    mustResetPassword: boolean;
    isSuperAdmin: boolean;
    organizationId: string | null;
    organizationName: string | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: string;
    mustResetPassword: boolean;
    isSuperAdmin: boolean;
    organizationId: string | null;
    organizationName: string | null;
  }
}
