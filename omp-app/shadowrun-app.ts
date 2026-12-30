/**
 * Shadowrun Custom OMP Application
 *
 * Bundles shadowrun skills, MCP servers, and configuration into a custom OMP application.
 * Similar to how red-run's install script sets up Claude Code with pentesting capabilities.
 */

import {
	createAgentSession,
	DefaultResourceLoader,
	getAgentDir,
	SessionManager,
	createSyntheticSourceInfo,
	type Skill,
} from "@earendil-works/pi-coding-agent";
import { resolve } from "node:path";
import { readdir } from "node:fs/promises";

// Shadowrun skill definition
const shadowrunSkills: Skill[] = [
	{
		name: "network-recon",
		description: "Network reconnaissance and port scanning with nmap",
		filePath: "/virtual/network-recon/SKILL.md",
		baseDir: "/virtual/network-recon",
		sourceInfo: createSyntheticSourceInfo("/virtual/network-recon/SKILL.md", { source: "shadowrun" }),
		disableModelInvocation: false,
	},
	{
		name: "web-discovery",
		description: "Web application discovery and enumeration",
		filePath: "/virtual/web-discovery/SKILL.md",
		baseDir: "/virtual/web-discovery",
		sourceInfo: createSyntheticSourceInfo("/virtual/web-discovery/SKILL.md", { source: "shadowrun" }),
		disableModelInvocation: false,
	},
	// Add more skills as needed
];

// Custom resource loader that includes shadowrun skills
const resourceLoader = new DefaultResourceLoader({
	cwd: process.cwd(),
	agentDir: getAgentDir(),
	skillsOverride: (current) => {
		return {
			skills: [...current.skills, ...shadowrunSkills],
			diagnostics: current.diagnostics,
		};
	},
});

await resourceLoader.reload();

// Create session with shadowrun configuration
const { session } = await createAgentSession({
	resourceLoader,
	sessionManager: SessionManager.inMemory(),
	// Add MCP servers configuration here
	// Add custom tools here
	// Add custom extensions here
});

try {
	// Subscribe to events
	session.subscribe((event) => {
		if (event.type === "message_update" && event.assistantMessageEvent.type === "text_delta") {
			process.stdout.write(event.assistantMessageEvent.delta);
		}
	});

	// Start the session
	await session.prompt("Initialize shadowrun engagement");
	
	console.log("\n=== Shadowrun Session Initialized ===");
	console.log("Skills loaded:", shadowrunSkills.map(s => s.name).join(", "));
	console.log("Use /shadowrun-ctf to start an engagement");
	
} finally {
	session.dispose();
}