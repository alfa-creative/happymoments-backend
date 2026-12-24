/// <reference types="node" />
/** নিজের কম্পিউটার, Render বা VPS-এ চালানোর জন্য */
import { serve } from "@hono/node-server";
import { app } from "./app.js";
const port = Number(process.env.PORT) || 4000;
serve({ fetch: app.fetch, port }, () => console.log(`Backend চলছে: http://localhost:${port}`));
