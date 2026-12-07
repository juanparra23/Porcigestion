import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import { operationRoutes } from "@/shared/contracts/operation-routes";

const root = process.cwd();
function sources(folder: string): string[] {
  return readdirSync(path.join(root, folder), { withFileTypes: true }).flatMap(
    (e) =>
      e.isDirectory()
        ? sources(`${folder}/${e.name}`)
        : /\.(ts|tsx)$/.test(e.name)
          ? [`${folder}/${e.name}`]
          : [],
  );
}
function dependencies(file: string) {
  const tree = ts.createSourceFile(
    file,
    readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
    true,
  );
  const imports: { spec: string; typeOnly: boolean }[] = [];
  function walk(n: ts.Node) {
    if (
      (ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) &&
      n.moduleSpecifier &&
      ts.isStringLiteral(n.moduleSpecifier)
    ) {
      const clause = ts.isImportDeclaration(n) ? n.importClause : undefined;
      const typeOnly = ts.isExportDeclaration(n)
        ? n.isTypeOnly
        : !!clause?.isTypeOnly ||
          !!(
            clause?.namedBindings &&
            ts.isNamedImports(clause.namedBindings) &&
            clause.namedBindings.elements.every((e) => e.isTypeOnly)
          );
      imports.push({ spec: n.moduleSpecifier.text, typeOnly });
    }
    if (
      ts.isCallExpression(n) &&
      n.expression.kind === ts.SyntaxKind.ImportKeyword &&
      n.arguments[0] &&
      ts.isStringLiteral(n.arguments[0])
    )
      imports.push({ spec: n.arguments[0].text, typeOnly: false });
    ts.forEachChild(n, walk);
  }
  walk(tree);
  return imports.map((d) => ({
    ...d,
    target: d.spec.startsWith("@/")
      ? d.spec.slice(2)
      : d.spec.startsWith(".")
        ? path.posix.normalize(
            path.posix.join(path.posix.dirname(file), d.spec),
          )
        : d.spec,
  }));
}
test("Frontend cannot import backend, SQL clients or generated database models", () => {
  const violations: string[] = [];
  for (const file of sources("frontend"))
    for (const d of dependencies(file))
      if (
        /^(backend\/|generated\/|@prisma\/|pg$|node:|server-only$)/.test(
          d.target,
        )
      )
        violations.push(`${file} -> ${d.spec}`);
  assert.deepEqual(violations, []);
});
test("Backend and shared contracts have no dependency on frontend components", () => {
  const violations: string[] = [];
  for (const folder of ["backend", "shared"])
    for (const file of sources(folder))
      for (const d of dependencies(file)) {
        if (
          d.target.startsWith("frontend/") ||
          /^(react|react-dom)(\/|$)/.test(d.target) ||
          (folder === "shared" &&
            (d.target.startsWith("backend/") ||
              (d.target.startsWith("generated/") && !d.typeOnly)))
        )
          violations.push(`${file} -> ${d.spec}`);
      }
  assert.deepEqual(violations, []);
});
test("Atoms are reusable UI primitives with no application or data-service dependency", () => {
  const violations: string[] = [];
  for (const file of sources("frontend/components/atoms"))
    for (const d of dependencies(file))
      if (
        /^frontend\/(features|services|hooks|context|app|components\/(molecules|organisms|templates))\//.test(
          d.target,
        )
      )
        violations.push(`${file} -> ${d.spec}`);
  assert.deepEqual(violations, []);
});
test("Next routes delegate backend work instead of containing SQL or domain services", () => {
  for (const file of sources("app/api")) {
    const route = readFileSync(file, "utf8");
    assert.ok(route.split("\n").length < 22, file);
    assert.match(route, /@\/backend\/modules\/[^/]+\/controller\/[^/]+/, file);
    assert.doesNotMatch(
      route,
      /\b(select|insert into|update .*set|new PrismaClient)\b/i,
      file,
    );
  }
  const page = readFileSync("frontend/app/farm-app.tsx", "utf8");
  assert.ok(page.split("\n").length < 30);
  assert.doesNotMatch(page, /fetch\(|\.query\(|useState\(/);
});

test("Runtime has no example mode or imports from test fixtures", () => {
  const violations: string[] = [];
  for (const folder of ["frontend", "backend", "shared", "app"])
    for (const file of sources(folder)) {
      if (/\bdemo(Data|Command|Banner)?\b/i.test(readFileSync(file, "utf8")))
        violations.push(file);
      for (const d of dependencies(file))
        if (d.target.startsWith("tests/"))
          violations.push(`${file} -> ${d.spec}`);
    }
  assert.deepEqual(violations, []);
});

test("Domain stays independent of application, persistence, HTTP and external SDKs", () => {
  const violations: string[] = [];
  for (const file of sources("backend").filter((file) =>
    file.includes("/domain/"),
  )) {
    for (const dependency of dependencies(file)) {
      if (
        /\/(application|infrastructure|presentation|service|controller)\//.test(
          dependency.target,
        ) ||
        /\/repository\/(postgres|prisma|supabase)\//.test(dependency.target) ||
        /^(pg|@prisma|@supabase|next|react|node:)/.test(dependency.target)
      )
        violations.push(`${file} -> ${dependency.spec}`);
      if (
        /backend\/modules\/[^/]+\/public$/.test(dependency.target) &&
        !dependency.typeOnly
      )
        violations.push(`${file} -> runtime public API`);
    }
  }
  assert.deepEqual(violations, []);
});

test("Use cases contain no SQL, HTTP response handling, environment access or infrastructure imports", () => {
  const violations: string[] = [];
  for (const file of sources("backend").filter(
    (file) =>
      file.includes("/application/") ||
      file.includes("/service/") ||
      file.endsWith(".service.ts"),
  )) {
    for (const dependency of dependencies(file))
      if (
        /\/(infrastructure|presentation|controller)\//.test(
          dependency.target,
        ) ||
        /\/repository\/(postgres|prisma)\//.test(dependency.target) ||
        /^(pg|@prisma|@supabase|next|react)/.test(dependency.target)
      )
        violations.push(`${file} -> ${dependency.spec}`);
    const source = readFileSync(file, "utf8");
    if (/\.query\(|\bResponse\.|process\.env|\bPoolClient\b/.test(source))
      violations.push(`${file} contains infrastructure work`);
  }
  assert.deepEqual(violations, []);
});

test("Every write operation has a concrete route, a module controller, a service and a DTO", () => {
  for (const [operation, route] of Object.entries(operationRoutes)) {
    const file = `app${route.path.replace(":id", "[id]")}/route.ts`;
    const source = readFileSync(file, "utf8");
    assert.match(source, new RegExp(route.controller), operation);
    const controller = `backend/modules/${route.module}/controller/${route.module}.ts`;
    const controllerSource = readFileSync(controller, "utf8");
    assert.ok(
      controllerSource.includes(`services.${route.module}.${route.controller}`),
      operation,
    );
    assert.ok(controllerSource.includes(`../dto/`), operation);
    assert.ok(
      readFileSync(
        `backend/modules/${route.module}/service/${route.module}.ts`,
        "utf8",
      ).includes(`"${operation}"`),
      operation,
    );
  }
});

test("Controllers delegate persistence and rules to services", () => {
  for (const file of sources("backend/modules").filter((file) =>
    file.includes("/controller/"),
  )) {
    const source = readFileSync(file, "utf8");
    assert.doesNotMatch(
      source,
      /\.query\(|new PrismaClient|process\.env|\bPoolClient\b/,
      file,
    );
    assert.ok(
      !dependencies(file).some(
        (dependency) =>
          /\/(database|repository|repositories)\//.test(dependency.target) ||
          dependency.target.endsWith(".repository"),
      ),
      file,
    );
  }
});

test("Functional modules communicate only through their declared public APIs", () => {
  const violations: string[] = [];
  for (const file of sources("backend/modules")) {
    const feature = file.split("/")[2];
    for (const dependency of dependencies(file)) {
      const other = dependency.target.match(
        /^backend\/modules\/([^/]+)\/(.+)$/,
      );
      if (other && other[1] !== feature && other[2] !== "public")
        violations.push(`${file} -> ${dependency.spec}`);
    }
  }
  assert.deepEqual(violations, []);
});

test("Module dependencies have no runtime cycles", () => {
  const modules = sources("backend/modules");
  const graph = new Map<string, Set<string>>();
  for (const file of modules) {
    const own = file.split("/")[2];
    if (!graph.has(own)) graph.set(own, new Set());
    for (const dependency of dependencies(file)) {
      const other = dependency.target.match(
        /^backend\/modules\/([^/]+)\//,
      )?.[1];
      if (!dependency.typeOnly && other && other !== own)
        graph.get(own)!.add(other);
    }
  }
  function visit(feature: string, chain: string[]) {
    assert.ok(
      !chain.includes(feature),
      `Runtime dependency cycle: ${[...chain, feature].join(" -> ")}`,
    );
    for (const dependency of graph.get(feature) || [])
      visit(dependency, [...chain, feature]);
  }
  for (const feature of graph.keys()) visit(feature, []);
});

test("Business DTOs and validation are independent of UI form definitions", () => {
  for (const file of sources("shared")) {
    assert.ok(
      !dependencies(file).some((d) => d.target.startsWith("frontend/")),
      file,
    );
    assert.doesNotMatch(
      readFileSync(file, "utf8"),
      /\bFormSpec\b|\bsourceRows\b|\bfields\.map\b/,
    );
  }
});
