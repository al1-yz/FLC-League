/**
 * Writes the JSON Schema of every content file type to docs/content-schema/<type>.schema.json,
 * from the authoring shapes in src/content/authoring.ts. Run with: npm run schema:generate
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { jsonSchemas } from "../src/content/authoring.ts";

const dir = join("docs", "content-schema");
mkdirSync(dir, { recursive: true });
for (const [name, schema] of Object.entries(jsonSchemas())) {
  writeFileSync(join(dir, `${name}.schema.json`), `${JSON.stringify(schema, null, 2)}\n`);
  console.log(`docs/content-schema/${name}.schema.json`);
}
