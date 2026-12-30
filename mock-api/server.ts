import { randomUUID } from 'node:crypto';
import { config } from 'dotenv';
import express, { type ErrorRequestHandler, type Request } from 'express';
import { z } from 'zod';

config({ quiet: true });

const PORT = 3000;

const seed = z
  .object({
    ADMIN_EMAIL: z.email(),
    ADMIN_PASSWORD: z.string().min(1),
    VIEWER_EMAIL: z.email(),
    VIEWER_PASSWORD: z.string().min(1),
  })
  .parse(process.env);

interface StoredUser {
  id: string;
  email: string;
  name: string;
  password: string;
  role: 'admin' | 'viewer';
  createdAt: string;
}

class HttpError extends Error {
  constructor(
    readonly statusCode: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

const nameSchema = z.string().regex(/\S/, 'Must not be blank');
const loginBody = z.object({ email: z.email(), password: z.string().min(1) });
const createBody = z.object({ email: z.email(), name: nameSchema, password: z.string().min(8) });
const updateBody = z.object({ name: nameSchema });

const users = new Map<string, StoredUser>();
const userIdByToken = new Map<string, string>();

function addUser(data: Pick<StoredUser, 'email' | 'name' | 'password' | 'role'>): StoredUser {
  const user = { ...data, id: randomUUID(), createdAt: new Date().toISOString() };
  users.set(user.id, user);
  return user;
}

function findByEmail(email: string): StoredUser | undefined {
  return [...users.values()].find((user) => user.email === email);
}

function toResponse({ id, email, name, createdAt }: StoredUser) {
  return { id, email, name, createdAt };
}

function authenticate(req: Request): StoredUser {
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1] ?? '';
  const user = users.get(userIdByToken.get(token) ?? '');
  if (!user) throw new HttpError(401, 'Missing or invalid token');
  return user;
}

function requireAdmin(req: Request): void {
  if (authenticate(req).role !== 'admin') throw new HttpError(403, 'Admin role required');
}

function getUser(id: string): StoredUser {
  const user = users.get(id);
  if (!user) throw new HttpError(404, 'User not found');
  return user;
}

function parseJson(text: unknown): unknown {
  if (typeof text !== 'string') return undefined;
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, 'Malformed JSON');
  }
}

function parseBody<T>(schema: z.ZodType<T>, req: Request): T {
  const result = schema.safeParse(parseJson(req.body));
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    throw new HttpError(400, 'Validation failed', details);
  }
  return result.data;
}

addUser({ email: seed.ADMIN_EMAIL, password: seed.ADMIN_PASSWORD, name: 'Admin', role: 'admin' });
addUser({ email: seed.VIEWER_EMAIL, password: seed.VIEWER_PASSWORD, name: 'Viewer', role: 'viewer' });

const app = express();

// The body stays text here, so each handler parses it only after the 401, 403 and 404 checks.
app.use(express.text({ type: 'application/json' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = parseBody(loginBody, req);
  const user = findByEmail(email);
  if (user?.password !== password) throw new HttpError(401, 'Wrong email or password');
  const token = randomUUID();
  userIdByToken.set(token, user.id);
  res.status(200).json({ token });
});

app.post('/api/users', (req, res) => {
  requireAdmin(req);
  const body = parseBody(createBody, req);
  if (findByEmail(body.email)) throw new HttpError(409, 'Email already exists');
  res.status(201).json(toResponse(addUser({ ...body, role: 'viewer' })));
});

app.get('/api/users/:id', (req, res) => {
  authenticate(req);
  res.status(200).json(toResponse(getUser(req.params.id)));
});

app.patch('/api/users/:id', (req, res) => {
  requireAdmin(req);
  const user = getUser(req.params.id);
  user.name = parseBody(updateBody, req).name;
  res.status(200).json(toResponse(user));
});

app.delete('/api/users/:id', (req, res) => {
  requireAdmin(req);
  users.delete(getUser(req.params.id).id);
  res.status(204).end();
});

// Express recognises an error handler by its four parameters.
const handleError: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
  if (error instanceof HttpError) {
    const { statusCode, message, details } = error;
    res.status(statusCode).json({ statusCode, message, details });
    return;
  }
  console.error(error);
  res.status(500).json({ statusCode: 500, message: 'Internal server error' });
};
app.use(handleError);

app.listen(PORT, (error) => {
  if (error) throw error;
  console.log(`Fake API running at http://localhost:${PORT}/api`);
});
