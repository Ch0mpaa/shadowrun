/**
 * Shadowrun Custom OMP Application
 *
 * Bundles shadowrun skills into a custom OMP application built on the
 * pi-coding-agent SDK. Skills are discovered dynamically from ../skills —
 * every SKILL.md on disk is loaded, so the app never drifts from the repo.
 *
 * Usage:
 *   bun run shadowrun-app.ts            # interactive TUI with all skills
 *   SHADOWRUN_LIST_SKILLS=1 bun run shadowrun-app.ts   # load + report, no TUI
 */

import {
	createAgentSessionServices,
	createAgentSessionFromServices,
	createAgentSessionRuntime,
	SessionManager,
	InteractiveMode,
	getAgentDir,
	type AgentSessionServices,
} from "@earendil-works/pi-coding-agent";
import { resolve, dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { readdirSync, readFileSync, statSync } from "node:fs";

const appDir = dirname(fileURLToPath(import.meta.url));

// Skills directory resolution order:
//   1. $SHADOWRUN_SKILLS_DIR (explicit override)
//   2. ./skills   (installed layout: installer copies skills/ next to the app)
//   3. ../skills  (repo dev layout: omp-app/ sits beside skills/)
function resolveSkillsDir(): string {
	const candidates = [
		process.env.SHADOWRUN_SKILLS_DIR,
		resolve(appDir, "skills"),
		resolve(appDir, "..", "skills"),
	].filter((p): p is string => Boolean(p));
	for (const c of candidates) {
		try {
			if (statSync(c, { throwIfNoEntry: false })?.isDirectory()) return c;
		} catch {
			// ignore unreadable candidates
		}
	}
	return candidates[candidates.length - 1];
}

const skillsDir = resolveSkillsDir();

// ---------------------------------------------------------------------------
// Banner
// ---------------------------------------------------------------------------

function printBanner(): void {
	try {
		const logo = readFileSync(resolve(appDir, "..", "logo.txt"), "utf8");
		console.log(logo);
	} catch {
		// logo is optional
	}
	console.log("Shadowrun — pentesting skills for AI agents");
	console.log(`Skills directory: ${skillsDir}`);
	console.log("");
}

// ---------------------------------------------------------------------------
// Skill discovery (oracle: count SKILL.md on disk, compare with loaded)
// ---------------------------------------------------------------------------

function countSkillFilesOnDisk(dir: string): number {
	let count = 0;
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		const full = join(dir, entry.name);
		if (entry.isDirectory()) {
			count += countSkillFilesOnDisk(full);
		} else if (entry.isFile() && entry.name === "SKILL.md") {
			count += 1;
		}
	}
	return count;
}

interface SkillCheck {
	onDisk: number;
	loaded: number;
	missing: string[];
}

function verifySkills(services: AgentSessionServices): SkillCheck {
	const { skills, diagnostics } = services.resourceLoader.getSkills();
	const loadedPaths = new Set(skills.map((s) => s.filePath));

	const onDisk = countSkillFilesOnDisk(skillsDir);
	const missing: string[] = [];
	for (const entry of walkSkillDirs(skillsDir)) {
		if (!loadedPaths.has(entry)) missing.push(relative(skillsDir, entry));
	}

	for (const d of diagnostics) {
		console.warn(`[shadowrun] skill diagnostic (${d.type}): ${d.message}${d.path ? ` — ${d.path}` : ""}`);
	}

	return { onDisk, loaded: skills.length, missing };
}

function walkSkillDirs(dir: string): string[] {
	const out: string[] = [];
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		const full = join(dir, entry.name);
		if (entry.isDirectory()) {
			out.push(...walkSkillDirs(full));
		} else if (entry.isFile() && entry.name === "SKILL.md") {
			out.push(full);
		}
	}
	return out;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
	printBanner();

	if (!statSync(skillsDir, { throwIfNoEntry: false })?.isDirectory()) {
		console.error(`[shadowrun] skills directory not found: ${skillsDir}`);
		process.exit(1);
	}

	const cwd = process.cwd();
	const agentDir = getAgentDir();

	// 1. Services — dynamic skill discovery from the repo's skills/ tree.
	const services = await createAgentSessionServices({
		cwd,
		agentDir,
		resourceLoaderOptions: {
			additionalSkillPaths: [skillsDir],
		},
	});

	// 2. Verify every skill on disk actually loaded.
	const check = verifySkills(services);
	console.log(`[shadowrun] skills on disk: ${check.onDisk}, loaded: ${check.loaded}`);
	if (check.missing.length > 0) {
		console.error(`[shadowrun] ${check.missing.length} skill(s) failed to load:`);
		for (const m of check.missing) console.error(`  - ${m}`);
		process.exit(1);
	}
	console.log(`[shadowrun] all ${check.loaded} skills verified`);

	if (process.env.SHADOWRUN_LIST_SKILLS) {
		const { skills } = services.resourceLoader.getSkills();
		for (const s of skills.sort((a, b) => a.name.localeCompare(b.name))) {
			console.log(`  ${s.name.padEnd(32)} ${s.description.slice(0, 72)}`);
		}
		return;
	}

	// 3. Runtime factory — reused by /new, /resume, /fork inside the TUI.
	const createRuntime = async (opts: {
		cwd: string;
		agentDir: string;
		sessionManager: SessionManager;
	}) => {
		const svc = await createAgentSessionServices({
			cwd: opts.cwd,
			agentDir: opts.agentDir,
			resourceLoaderOptions: {
				additionalSkillPaths: [skillsDir],
			},
		});
		const created = await createAgentSessionFromServices({
			services: svc,
			sessionManager: opts.sessionManager,
		});
		return { ...created, services: svc, diagnostics: [] };
	};

	const sessionManager = SessionManager.create(cwd);
	const runtime = await createAgentSessionRuntime(createRuntime, {
		cwd,
		agentDir,
		sessionManager,
	});

	// 4. Interactive TUI.
	const mode = new InteractiveMode(runtime, { verbose: true });
	await mode.run();
}

main().catch((err) => {
	console.error("[shadowrun] fatal:", err);
	process.exit(1);
});