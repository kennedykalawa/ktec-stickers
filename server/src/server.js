import { createApp } from './app.js';
import { env } from './shared/config/env.js';

const app = createApp();

app.listen(env.port, () => {
  console.log(`Sticker Shop API running on http://localhost:${env.port}`);
});
