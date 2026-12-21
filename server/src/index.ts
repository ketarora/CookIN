import express from 'express';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
import cors from 'cors';
import { config, aiProvider } from './config';
import { geminiKeyStatus, lastModelUsed } from './services/ai';
import { db } from './db';
import { ApiError, errorMiddleware } from './lib/http';
import authRoutes from './routes/auth';
import stockRoutes from './routes/stock';
import recipeRoutes from './routes/recipes';
import planRoutes from './routes/plan';
import logRoutes from './routes/logs';
import agentRoutes from './routes/agent';
import swiggyRoutes from './routes/swiggy';
import shoppingRoutes from './routes/shopping';

const app = express();
app.set('trust proxy', 1);

/** Only the prototype origin (or Render's own URL) may call this API; no wildcard in production. */
const allowed = new Set(
  [config.APP_ORIGIN, process.env.RENDER_EXTERNAL_URL, 'http://localhost:4321', 'http://127.0.0.1:4321']
    .filter((origin): origin is string => Boolean(origin))
    .map((origin) => origin.replace(/\/$/, '')),
);
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowed.has(origin)) return callback(null, true);
      // A rejected origin is a 403, not an internal server error.
      return callback(new ApiError(403, 'Origin not allowed'));
    },
  }),
);

// Fridge photos arrive as base64, so the body limit is deliberately generous.
app.use(express.json({ limit: '12mb' }));

/** Liveness plus a capability map the UI uses to show honest status chips. */
app.get('/health', (_req, res) => {
  const recipes = db.prepare('SELECT COUNT(*) AS n FROM recipes').get() as { n: number };
  res.json({
    ok: true,
    service: 'cookin-api',
    ai: aiProvider ?? 'none',
    aiModel: lastModelUsed() || null,
    geminiKeys: geminiKeyStatus(),
    openrouterConfigured: Boolean(config.OPENROUTER_API_KEY),
    swiggy: 'oauth',
    recipes: recipes.n,
    version: '1.0.0',
  });
});

app.use('/auth', authRoutes);
app.use('/stock', stockRoutes);
app.use('/recipes', recipeRoutes);
app.use('/plan', planRoutes);
app.use('/logs', logRoutes);
app.use('/shopping', shoppingRoutes);
app.use('/agent', agentRoutes);
app.use('/swiggy', swiggyRoutes);

const publicDir = path.resolve(__dirname, '..', 'public');
if (existsSync(publicDir)) {
  // Single-service deploy: the built prototype ships inside server/public.
  app.use(express.static(publicDir));
  const apiPrefixes = ['/auth', '/stock', '/recipes', '/plan', '/logs', '/shopping', '/agent', '/swiggy', '/health'];
  app.get('*', (req, res, next) => {
    if (apiPrefixes.some((prefix) => req.path === prefix || req.path.startsWith(`${prefix}/`))) {
      return next();
    }
    res.sendFile(path.join(publicDir, 'index.html'));
  });
}

app.use((_req, res) => res.status(404).json({ error: 'Not found' }));
app.use(errorMiddleware);

app.listen(config.PORT, '0.0.0.0', () => {
  console.log(`cookin-api listening on http://127.0.0.1:${config.PORT}`);
  console.log(`  ai: ${aiProvider ?? 'none (heuristic fallback)'}`);
  console.log('  swiggy mcp: live OAuth (each user connects their own account)');
});
