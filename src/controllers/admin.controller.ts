import { Request, Response } from "express";
import { fieldError, getValidated } from "../middlewares/validate.middleware";
import { AdminService } from "../services/admin.service";
import type {
  CreateAdminInput,
  DisableUserInput,
  ListUsersQuery,
  SetRoleInput,
} from "../types/admin.type";
import type { UserIdParams } from "../types/user.type";
import { AdminActionsService } from "../services/adminActions.service";
import type { ListActionsQuery } from "../types/admin.type";
import { AdminStatsService } from "../services/adminStats.service";

const ADMIN_ERRORS: Record<string, [number, object]> = {
  EMAIL_EXISTS: [
    409,
    fieldError("email", "Există deja un cont cu această adresă de email."),
  ],
  SELF_ROLE: [400, { error: "Nu îți poți schimba propriul rol." }],
  NOT_FOUND: [404, { error: "Utilizatorul nu a fost găsit." }],
  FORBIDDEN: [403, { error: "Acțiune interzisă.", code: "FORBIDDEN" }],
  SELF_DISABLE: [400, { error: "Nu îți poți dezactiva propriul cont." }],
  CANNOT_DISABLE_ADMIN: [
    409,
    {
      error:
        "Un administrator nu poate fi dezactivat. Elimină-i mai întâi rolul de admin.",
    },
  ],
  USER_DISABLED: [
    409,
    { error: "Un cont dezactivat nu poate deveni administrator." },
  ],
};

const sendAdminError = (res: Response, error: unknown, context: string) => {
  const mapped =
    error instanceof Error ? ADMIN_ERRORS[error.message] : undefined;

  if (mapped) {
    const [status, body] = mapped;
    return res.status(status).json(body);
  }

  console.error(`${context}:`, error);
  return res.status(500).json({ error: "Eroare internă a serverului." });
};

export class AdminController {
  private adminService = new AdminService();
  private adminActionsService = new AdminActionsService();
  private adminStatsService = new AdminStatsService();

  listUsers = async (req: Request, res: Response) => {
    const query = getValidated<ListUsersQuery>(req, "query");

    try {
      return res.status(200).json(await this.adminService.listUsers(query));
    } catch (error) {
      return sendAdminError(res, error, "Eroare la listarea utilizatorilor");
    }
  };

  createAdmin = async (req: Request, res: Response) => {
    const actorId = req.user?.id;
    if (!actorId) {
      return res.status(401).json({ error: "Neautorizat." });
    }

    const body = getValidated<CreateAdminInput>(req, "body");

    try {
      const user = await this.adminService.createAdmin(actorId, body);
      return res.status(201).json(user);
    } catch (error) {
      return sendAdminError(res, error, "Eroare la crearea administratorului");
    }
  };

  setRole = async (req: Request, res: Response) => {
    const actorId = req.user?.id;
    if (!actorId) {
      return res.status(401).json({ error: "Neautorizat." });
    }

    const { id } = getValidated<UserIdParams>(req, "params");
    const { role } = getValidated<SetRoleInput>(req, "body");

    try {
      const user = await this.adminService.setRole(actorId, id, role);
      return res.status(200).json(user);
    } catch (error) {
      return sendAdminError(res, error, "Eroare la schimbarea rolului");
    }
  };

  disableUser = async (req: Request, res: Response) => {
    const actorId = req.user?.id;
    if (!actorId) {
      return res.status(401).json({ error: "Neautorizat." });
    }

    const { id } = getValidated<UserIdParams>(req, "params");
    const body = getValidated<DisableUserInput>(req, "body");

    try {
      const user = await this.adminService.disableUser(actorId, id, body);
      return res.status(200).json(user);
    } catch (error) {
      return sendAdminError(res, error, "Eroare la dezactivarea contului");
    }
  };

  enableUser = async (req: Request, res: Response) => {
    const actorId = req.user?.id;
    if (!actorId) {
      return res.status(401).json({ error: "Neautorizat." });
    }

    const { id } = getValidated<UserIdParams>(req, "params");

    try {
      const user = await this.adminService.enableUser(actorId, id);
      return res.status(200).json(user);
    } catch (error) {
      return sendAdminError(res, error, "Eroare la reactivarea contului");
    }
  };

  listActions = async (req: Request, res: Response) => {
    const query = getValidated<ListActionsQuery>(req, "query");

    try {
      return res
        .status(200)
        .json(await this.adminActionsService.listActions(query));
    } catch (error) {
      return sendAdminError(res, error, "Eroare la listarea acțiunilor");
    }
  };

  getStats = async (_req: Request, res: Response) => {
    try {
      return res.status(200).json(await this.adminStatsService.getStats());
    } catch (error) {
      return sendAdminError(res, error, "Eroare la încărcarea statisticilor");
    }
  };
}
