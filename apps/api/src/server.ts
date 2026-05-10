import { env } from "./config/env.js";
import { buildServer } from "./app.js";

const app = await buildServer({ logger: true });

await app
  .listen({ port: env.PORT, host: "0.0.0.0" })
  .then(() => app.log.info(`API running on port ${env.PORT}`))
  .catch((err) => {
    app.log.error(err);
    process.exit(1);
  });
