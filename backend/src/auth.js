import 'express-session';
export function requireAuth(req, res, next) {
    if (!req.session.userId) {
        res.status(401).send('Требуется авторизация.');
        return;
    }
    next();
}
export function requireAdmin(req, res, next) {
    if (req.session.role !== 'admin') {
        res.status(403).send('Доступ только для администратора.');
        return;
    }
    next();
}
//# sourceMappingURL=auth.js.map