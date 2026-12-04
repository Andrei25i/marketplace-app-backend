import { user_role } from "@prisma/client";

export interface AuthUser {
  id: string;
  sessionId: string;
  role: user_role;
}

export type ValidatedParts = Partial<
  Record<"params" | "query" | "body", unknown>
>;

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      validated?: ValidatedParts;
    }
  }
}
