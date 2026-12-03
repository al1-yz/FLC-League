import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { loadKnowledgeBase } from "@/content";
import { files, jsonSchemas, shapeFor } from "@/content/authoring";

/** Every fenced example in the guide that names its file: ```yaml file=<path> */
function guideExamples(): { path: string; text: string }[] {
  const guide = readFileSync("docs/content-format.md", "utf8").replace(/\r\n/g, "\n");
  return [...guide.matchAll(/```(?:yaml|json) file=(\S+)\n([\s\S]*?)```/g)].map(([, path, text]) => ({ path, text }));
}

describe("Content format guide", () => {
  const examples = guideExamples();

  it("has one complete example for every file type a writer produces", () => {
    const covered = new Set(examples.map((e) => shapeFor(e.path)).filter(Boolean));
    expect([...covered].sort()).toEqual(Object.keys(files).sort());
  });

  it("its examples load with zero validation issues, and every one of them is shown", () => {
    const dir = mkdtempSync(join(tmpdir(), "flc-guide-"));
    for (const { path, text } of examples) {
      mkdirSync(dirname(join(dir, path)), { recursive: true });
      writeFileSync(join(dir, path), text);
    }
    const { kb, report } = loadKnowledgeBase(dir);

    expect(report.issues).toEqual([]);
    const matchup = kb.matchup("mid/orianna--syndra", "orianna");
    expect(matchup.groups.flatMap((g) => g.sections).flatMap((s) => s.insights)).toHaveLength(6);
    expect(matchup.references).toHaveLength(1);
    expect(matchup.groups.flatMap((g) => g.sections).flatMap((s) => s.conflicts)).toHaveLength(1);
    expect(kb.opponent("syndra").insights).toHaveLength(1);
    expect(kb.concept("wave-management").insights).toHaveLength(2);
    expect(kb.concept("wave-management").conflicts).toHaveLength(1);
    expect(kb.archetypeMatchup("mid/assassin--control-mage").insights).toHaveLength(1);
    expect(kb.unreviewed()).toHaveLength(10);
  });

  it("its examples satisfy the strict authoring shapes behind the JSON Schema", () => {
    for (const { path, text } of examples) {
      const shape = shapeFor(path);
      if (!shape) continue;
      const result = files[shape].safeParse(parse(text));
      expect(result.success ? [] : result.error.issues.map((i) => `${path}: ${i.path.join(".")} ${i.message}`)).toEqual([]);
    }
  });

  it("the committed JSON Schema is what `npm run schema:generate` produces", () => {
    const generated = jsonSchemas();
    expect(readdirSync("docs/content-schema").sort()).toEqual(Object.keys(generated).map((name) => `${name}.schema.json`).sort());
    for (const [name, schema] of Object.entries(generated))
      expect(JSON.parse(readFileSync(join("docs/content-schema", `${name}.schema.json`), "utf8"))).toEqual(schema);
  });
});
