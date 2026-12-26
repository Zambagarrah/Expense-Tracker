import { createApp } from './app.js';
import { createPool, migrate } from './db.js';

const port = Number(process.env.PORT ?? 3001);
const pool = createPool();

await migrate(pool);

const server = createApp({ pool }).listen(port, '0.0.0.0', () => {
  console.log(`Expense Tracker API listening on port ${port}`);
});

// Let Dokploy stop the container cleanly during redeploys.
for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => {
    server.close(() => pool.end().then(() => process.exit(0)));
  });
}
