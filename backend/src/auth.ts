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

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
    if (!req.session.userId) {
        res.status(401).send('Требуется авторизация.');
        return;
    }
    next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
    if (req.session.role !== 'admin') {
        res.status(403).send('Доступ только для администратора.');
        return;
    }
    next();
}
