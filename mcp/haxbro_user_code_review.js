export default {
  name: "haxbro_user_code_review",
  description: "Review source files with HAxBRO Code Writer checks for JavaScript syntax, CSS balance, JSON syntax, HTML structure and placeholder text. Static checks only; the code is not executed.",
  access: "user",
  inputSchema: {
    type: "object",
    required: ["request", "files"],
    properties: {
      request: { type: "string", maxLength: 10000 },
      files: {
        type: "array",
        items: {
          type: "object",
          required: ["path", "content"],
          properties: {
            path: { type: "string" },
            content: { type: "string" }
          }
        }
      }
    }
  },
  async handler({ request, files: incoming }) {
    const files = Array.isArray(incoming) ? incoming.slice(0, 100) : [];
    if (!files.length) throw new Error("Provide at least one source file.");
    let bytes = 0;
    const checks = [];
    const warnings = [];
    const seen = new Set();
    for (const file of files) {
      const path = String(file.path || "");
      const content = String(file.content || "");
      if (!path || path.startsWith("/") || path.includes("..") || seen.has(path)) throw new Error("Unsafe or duplicate file path: " + path);
      seen.add(path);
      bytes += new TextEncoder().encode(content).length;
      if (!content.trim()) throw new Error("Empty source file: " + path);
      const ext = path.split(".").pop().toLowerCase();
      if (ext === "js" || ext === "mjs" || ext === "cjs") {
        try {
          const normalized = content.replace(/^[ \t]*import[ \t]+[^;\n]+;?[ \t]*$/gm, "").replace(/^[ \t]*export[ \t]+(?=(?:async[ \t]+)?(?:function|class|const|let|var))/gm, "");
          new Function(normalized);
          checks.push({ name: "JavaScript syntax · " + path, ok: true, detail: "JavaScript parsed successfully; compile-only, not executed." });
        } catch (error) {
          checks.push({ name: "JavaScript syntax · " + path, ok: false, detail: String(error.message || error) });
        }
      } else if (ext === "css") {
        let depth = 0;
        for (const ch of content) { if (ch === "{") depth++; if (ch === "}") depth--; }
        checks.push({ name: "CSS structure · " + path, ok: depth === 0, detail: depth === 0 ? "CSS braces are balanced." : "CSS braces are unbalanced." });
      } else if (ext === "json") {
        try { JSON.parse(content); checks.push({ name: "JSON syntax · " + path, ok: true, detail: "JSON parsed successfully." }); }
        catch (error) { checks.push({ name: "JSON syntax · " + path, ok: false, detail: String(error.message || error) }); }
      } else if (ext === "ts" || ext === "tsx" || ext === "jsx") {
        warnings.push(path + ": TypeScript/JSX needs a transpiler; not compiled by this review.");
      }
    }
    const html = files.find(f => String(f.path || "").toLowerCase().endsWith(".html"));
    if (html) {
      const source = String(html.content || "").toLowerCase();
      checks.push({ name: "HTML structure", ok: source.includes("<html") && source.includes("<body") && source.includes("</html>"), detail: "Checks the basic HTML document structure." });
      checks.push({ name: "Responsive viewport", ok: source.includes('name="viewport"') || source.includes("name='viewport'"), detail: "Checks for a mobile viewport meta tag." });
    } else if (/website|web app|web application|landing page/i.test(request)) {
      checks.push({ name: "HTML entry point", ok: false, detail: "The request describes a web app but no HTML file was supplied." });
    }
    const all = files.map(f => String(f.content || "")).join("\n").toLowerCase();
    checks.push({ name: "No obvious placeholder text", ok: !all.includes("lorem ipsum") && !all.includes("replace me") && !all.includes("coming soon"), detail: "Scans the supplied source for common placeholders." });
    const passed = checks.filter(c => c.ok).length;
    const failed = checks.filter(c => !c.ok);
    return { ok: failed.length === 0, files: files.length, bytes, validation: { checks, passed, total: checks.length, passRate: checks.length ? Math.round(passed / checks.length * 100) : 0, failed, warnings, executionTested: false } };
  }
};