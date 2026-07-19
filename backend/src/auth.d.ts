import type { Request, Response, NextFunction } from 'express';
import type { Role } from './db.js';
import 'express-session';
declare module 'express-session' {
    interface SessionData {
        userId?: number;
        username?: string;
        role?: Role;
    }
}
export declare function requireAuth(req: Request, res: Response, next: NextFunction): void;
export declare function requireAdmin(req: Request, res: Response, next: NextFunction): void;
//# sourceMappingURL=auth.d.ts.map