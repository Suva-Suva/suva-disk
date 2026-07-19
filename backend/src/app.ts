import express from 'express';
// Импортируем типы отдельно, как того требует verbatimModuleSyntax
import type { Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import * as fs from 'fs';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';
import session from 'express-session';
import bcrypt from 'bcrypt';
import { countUsers, createUser, findUserByUsername, insertFile, listAllFiles, listFilesForUser, getFileById } from './db.js';
import { requireAuth } from './auth.js';

const app = express();
const PORT = 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Пути до фронтенда и папки загрузок
const FRONTEND_PUBLIC = path.join(__dirname, '..', '..', 'frontend', 'src');
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');

// Создаем папку для файлов, если её нет
if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Настраиваем multer — файл на диске хранится под случайным именем,
// оригинальное имя и владелец сохраняются отдельно в БД (см. insertFile)
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOAD_DIR),
    filename: (req, file, cb) => cb(null, randomUUID() + path.extname(file.originalname))
});
const upload = multer({ storage: storage });

// Сессии — храним userId/role на сервере, браузер получает только cookie с id сессии
app.use(session({
    secret: process.env.SESSION_SECRET ?? 'dev-secret',
    resave: false,
    saveUninitialized: false
}));

app.use(express.urlencoded({ extended: false }));

// index: false — чтобы express.static не отдавал index.html в обход проверки авторизации ниже
app.use(express.static(FRONTEND_PUBLIC, { index: false }));

// Главная страница (доступна только авторизованным)
app.get('/', (req: Request, res: Response) => {
    if (!req.session.userId) {
        res.redirect('/login.html');
        return;
    }
    res.sendFile(path.join(FRONTEND_PUBLIC, 'index.html'));
});

// API: Регистрация — первый зарегистрированный пользователь становится admin
app.post('/register', async (req: Request, res: Response) => {
    const { username, password } = req.body as { username?: string; password?: string };
    if (!username || !password) {
        res.status(400).send('Логин и пароль обязательны.');
        return;
    }
    if (findUserByUsername(username)) {
        res.status(409).send('Такой пользователь уже существует.');
        return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const role = countUsers() === 0 ? 'admin' : 'user';
    const user = createUser(username, passwordHash, role);

    req.session.userId = user.id;
    req.session.username = user.username;
    req.session.role = user.role;
    res.redirect('/');
});

// API: Логин
app.post('/login', async (req: Request, res: Response) => {
    const { username, password } = req.body as { username?: string; password?: string };
    const user = username ? findUserByUsername(username) : undefined;
    if (!user || !(await bcrypt.compare(password ?? '', user.password_hash))) {
        res.status(401).send('Неверный логин или пароль.');
        return;
    }

    req.session.userId = user.id;
    req.session.username = user.username;
    req.session.role = user.role;
    res.redirect('/');
});

// API: Логаут
app.post('/logout', (req: Request, res: Response) => {
    req.session.destroy(() => {
        res.redirect('/login.html');
    });
});

// API: Текущий пользователь (для шапки на фронте)
app.get('/me', requireAuth, (req: Request, res: Response) => {
    res.json({ username: req.session.username, role: req.session.role });
});

// 1. API: Загрузка файла
app.post('/upload', requireAuth, upload.single('file'), (req: Request, res: Response) => {
    if (!req.file) return res.status(400).send('Файл не выбран.');
    insertFile(req.session.userId!, req.file.filename, req.file.originalname);
    res.redirect('/');
});

// 2. API: Список файлов — admin видит все, остальные только свои
app.get('/files', requireAuth, (req: Request, res: Response) => {
    const files = req.session.role === 'admin'
        ? listAllFiles()
        : listFilesForUser(req.session.userId!);
    res.json(files);
});

// 3. API: Скачать файл — доступ только владельцу или admin
app.get('/download/:id', requireAuth, (req: Request, res: Response) => {
    const record = getFileById(Number(req.params.id));
    if (!record) {
        res.status(404).send('Файл не найден.');
        return;
    }
    if (req.session.role !== 'admin' && record.owner_id !== req.session.userId) {
        res.status(403).send('Нет доступа к этому файлу.');
        return;
    }
    res.download(path.join(UPLOAD_DIR, record.stored_name), record.original_name);
});

app.listen(PORT, () => {
    console.log(`Облако запущено на http://localhost:${PORT}`);
});