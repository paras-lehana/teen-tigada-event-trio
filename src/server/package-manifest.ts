/**
 * The package manifest: where package.json is and the app name and version it declares.
 *
 * Responsibility: find the package root from this folder (src/server under tsx, dist/node/server
 * after the build) and read the name and version, with safe stand-ins for a missing or odd file.
 * Boundary: reads one file and never the environment; config.ts assembles the result into the
 * server config. Its folder must stay within MAX_PACKAGE_DEPTH of the package root, because the
 * search starts from `import.meta.url`.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

/** src/server and dist/node/server sit two and three folders below the package root. */
const MAX_PACKAGE_DEPTH = 4;

const packageSchema = z.object({ name: z.string().min(1), version: z.string().min(1) });

/** The name and version a package manifest declares. */
type PackageManifest = z.infer<typeof packageSchema>;

/** Stand-ins for a missing manifest or one without a name or version. */
const FALLBACK_MANIFEST = { name: 'app', version: '0.0.0' } as const;

/** This module's folder, where the search for the package root starts. */
const MODULE_DIR = fileURLToPath(new URL('.', import.meta.url));

/**
 * The nearest folder at or above `start` holding a package.json (the package root), so the same
 * code finds it from src/server under tsx and from dist/node/server after the build.
 * @example
 * findPackageRoot(); // the folder holding package.json, searched from this module's folder
 */
export function findPackageRoot(start: string = MODULE_DIR): string {
  let dir = start;
  for (let level = 0; level < MAX_PACKAGE_DEPTH; level += 1) {
    if (existsSync(join(dir, 'package.json'))) return dir;
    dir = dirname(dir);
  }
  return start;
}

/**
 * Name and version from the package manifest; a missing or odd manifest gives safe stand-ins.
 * @example
 * readPackageManifest(findPackageRoot()); // { name, version } from package.json
 * readPackageManifest('/no/manifest'); // { name: 'app', version: '0.0.0' }
 */
export function readPackageManifest(root: string): PackageManifest {
  const path = join(root, 'package.json');
  if (!existsSync(path)) return FALLBACK_MANIFEST;
  const raw: unknown = JSON.parse(readFileSync(path, 'utf8'));
  const parsed = packageSchema.safeParse(raw);
  return parsed.success ? parsed.data : FALLBACK_MANIFEST;
}
