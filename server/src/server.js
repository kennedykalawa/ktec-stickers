import { createApp } from './app.js';
import { env } from './shared/config/env.js';

const app = createApp();

app.listen(env.port, '0.0.0.0', () => {
  console.log(`Sticker Shop API running on http://0.0.0.0:${env.port}`);
});
