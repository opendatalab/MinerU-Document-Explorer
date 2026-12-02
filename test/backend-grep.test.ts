import { describe, expect, it } from "vitest";
import { createDocxBackend } from "../src/backends/docx.js";
import { createMarkdownBackend } from "../src/backends/markdown.js";
import { createPdfBackend } from "../src/backends/pdf.js";
import { createPptxBackend } from "../src/backends/pptx.js";
import { openDatabase } from "../src/db.js";
import type { Store } from "../src/store.js";

describe.each([
  { format: "md", createBackend: createMarkdownBackend, address: "line:1" },
  { format: "pdf", createBackend: createPdfBackend, address: "pages:0" },
  { format: "docx", createBackend: createDocxBackend, address: "section:0" },
  { format: "pptx", createBackend: createPptxBackend, address: "slide:0" },
])("$format grep", ({ format, createBackend, address }) => {
  it("advances past zero-length matches and preserves keyword matches", async () => {
    const db = openDatabase(":memory:");
    try {
      db.exec(`
        CREATE TABLE documents (hash TEXT, active INTEGER);
        INSERT INTO documents VALUES ('abcdef123', 1);
        CREATE TABLE content (hash TEXT, doc TEXT);
        INSERT INTO content VALUES ('abcdef123', 'Hello');
        CREATE TABLE pages_cache (docid TEXT, page_idx INTEGER, text TEXT);
        INSERT INTO pages_cache VALUES ('abcdef', 0, 'Hello');
        CREATE TABLE section_map (docid TEXT, section_idx INTEGER, heading TEXT, level INTEGER, line_start INTEGER, line_end INTEGER);
        INSERT INTO section_map VALUES ('abcdef', 0, NULL, 1, 1, 1);
        CREATE TABLE slide_cache (docid TEXT, slide_idx INTEGER, title TEXT, text TEXT, tokens INTEGER);
        INSERT INTO slide_cache VALUES ('abcdef', 0, NULL, 'Hello', 1);
      `);
      const backend = createBackend({ db } as Store);
      const file = `fixture.${format}`;
      const keyword = await backend.grep(file, "abcdef", "hello");
      expect(keyword.map(({ address, match }) => ({ address, match })))
        .toEqual([{ address, match: "Hello" }]);

      const anchors = await backend.grep(file, "abcdef", "^|$");
      expect(anchors.map(({ address, match }) => ({ address, match })))
        .toEqual([{ address, match: "" }, { address, match: "" }]);
    } finally {
      db.close();
    }
  });
});
