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

// Shadowrun skill definitions - all 29 ported skills
const shadowrunSkills: Skill[] = [
	// AD attacks (15 skills)
	{ name: "acl-abuse", description: "ACL abuse and permission escalation in AD", filePath: "/virtual/ad/acl-abuse/SKILL.md", baseDir: "/virtual/ad/acl-abuse", sourceInfo: createSyntheticSourceInfo("/virtual/ad/acl-abuse/SKILL.md", { source: "shadowrun" }), disableModelInvocation: false },
	{ name: "ad-discovery", description: "Active Directory discovery and enumeration", filePath: "/virtual/ad/ad-discovery/SKILL.md", baseDir: "/virtual/ad/ad-discovery", sourceInfo: createSyntheticSourceInfo("/virtual/ad/ad-discovery/SKILL.md", { source: "shadowrun" }), disableModelInvocation: false },
	{ name: "ad-persistence", description: "AD persistence techniques (Golden Ticket, Silver Ticket, DCSync)", filePath: "/virtual/ad/ad-persistence/SKILL.md", baseDir: "/virtual/ad/ad-persistence", sourceInfo: createSyntheticSourceInfo("/virtual/ad/ad-persistence/SKILL.md", { source: "shadowrun" }), disableModelInvocation: false },
	{ name: "adcs-access-and-relay", description: "ADCS access and relay attacks", filePath: "/virtual/ad/adcs-access-and-relay/SKILL.md", baseDir: "/virtual/ad/adcs-access-and-relay", sourceInfo: createSyntheticSourceInfo("/virtual/ad/adcs-access-and-relay/SKILL.md", { source: "shadowrun" }), disableModelInvocation: false },
	{ name: "adcs-persistence", description: "ADCS persistence via certificate templates", filePath: "/virtual/ad/adcs-persistence/SKILL.md", baseDir: "/virtual/ad/adcs-persistence", sourceInfo: createSyntheticSourceInfo("/virtual/ad/adcs-persistence/SKILL.md", { source: "shadowrun" }), disableModelInvocation: false },
	{ name: "adcs-template-abuse", description: "ADCS template abuse and ESC attacks", filePath: "/virtual/ad/adcs-template-abuse/SKILL.md", baseDir: "/virtual/ad/adcs-template-abuse", sourceInfo: createSyntheticSourceInfo("/virtual/ad/adcs-template-abuse/SKILL.md", { source: "shadowrun" }), disableModelInvocation: false },
	{ name: "auth-coercion-relay", description: "Authentication coercion and relay attacks", filePath: "/virtual/ad/auth-coercion-relay/SKILL.md", baseDir: "/virtual/ad/auth-coercion-relay", sourceInfo: createSyntheticSourceInfo("/virtual/ad/auth-coercion-relay/SKILL.md", { source: "shadowrun" }), disableModelInvocation: false },
	{ name: "credential-dumping", description: "Credential dumping from LSASS, SAM, NTDS.dit", filePath: "/virtual/ad/credential-dumping/SKILL.md", baseDir: "/virtual/ad/credential-dumping", sourceInfo: createSyntheticSourceInfo("/virtual/ad/credential-dumping/SKILL.md", { source: "shadowrun" }), disableModelInvocation: false },
	{ name: "gpo-abuse", description: "Group Policy Object abuse and manipulation", filePath: "/virtual/ad/gpo-abuse/SKILL.md", baseDir: "/virtual/ad/gpo-abuse", sourceInfo: createSyntheticSourceInfo("/virtual/ad/gpo-abuse/SKILL.md", { source: "shadowrun" }), disableModelInvocation: false },
	{ name: "kerberos-delegation", description: "Kerberos delegation attacks (unconstrained, constrained, resource-based)", filePath: "/virtual/ad/kerberos-delegation/SKILL.md", baseDir: "/virtual/ad/kerberos-delegation", sourceInfo: createSyntheticSourceInfo("/virtual/ad/kerberos-delegation/SKILL.md", { source: "shadowrun" }), disableModelInvocation: false },
	{ name: "kerberos-roasting", description: "Kerberos roasting (Kerberoasting, AS-REP roasting)", filePath: "/virtual/ad/kerberos-roasting/SKILL.md", baseDir: "/virtual/ad/kerberos-roasting", sourceInfo: createSyntheticSourceInfo("/virtual/ad/kerberos-roasting/SKILL.md", { source: "shadowrun" }), disableModelInvocation: false },
	{ name: "kerberos-ticket-forging", description: "Kerberos ticket forging (Golden/Silver tickets)", filePath: "/virtual/ad/kerberos-ticket-forging/SKILL.md", baseDir: "/virtual/ad/kerberos-ticket-forging", sourceInfo: createSyntheticSourceInfo("/virtual/ad/kerberos-ticket-forging/SKILL.md", { source: "shadowrun" }), disableModelInvocation: false },
	{ name: "pass-the-hash", description: "Pass-the-hash and pass-the-ticket attacks", filePath: "/virtual/ad/pass-the-hash/SKILL.md", baseDir: "/virtual/ad/pass-the-hash", sourceInfo: createSyntheticSourceInfo("/virtual/ad/pass-the-hash/SKILL.md", { source: "shadowrun" }), disableModelInvocation: false },
	{ name: "sccm-exploitation", description: "SCCM/MECM exploitation and deployment abuse", filePath: "/virtual/ad/sccm-exploitation/SKILL.md", baseDir: "/virtual/ad/sccm-exploitation", sourceInfo: createSyntheticSourceInfo("/virtual/ad/sccm-exploitation/SKILL.md", { source: "shadowrun" }), disableModelInvocation: false },
	{ name: "trust-attacks", description: "AD trust relationship attacks (forest, domain)", filePath: "/virtual/ad/trust-attacks/SKILL.md", baseDir: "/virtual/ad/trust-attacks", sourceInfo: createSyntheticSourceInfo("/virtual/ad/trust-attacks/SKILL.md", { source: "shadowrun" }), disableModelInvocation: false },
	
	// Credential attacks (1 skill)
	{ name: "password-spraying", description: "Password spraying attacks", filePath: "/virtual/credential/password-spraying/SKILL.md", baseDir: "/virtual/credential/password-spraying", sourceInfo: createSyntheticSourceInfo("/virtual/credential/password-spraying/SKILL.md", { source: "shadowrun" }), disableModelInvocation: false },
	
	// CTF (1 skill)
	{ name: "ctf", description: "CTF-specific techniques and challenges", filePath: "/virtual/ctf/SKILL.md", baseDir: "/virtual/ctf", sourceInfo: createSyntheticSourceInfo("/virtual/ctf/SKILL.md", { source: "shadowrun" }), disableModelInvocation: false },
	
	// Evasion (1 skill)
	{ name: "av-edr-evasion", description: "AV/EDR evasion techniques", filePath: "/virtual/evasion/av-edr-evasion/SKILL.md", baseDir: "/virtual/evasion/av-edr-evasion", sourceInfo: createSyntheticSourceInfo("/virtual/evasion/av-edr-evasion/SKILL.md", { source: "shadowrun" }), disableModelInvocation: false },
	
	// Legacy (1 skill)
	{ name: "legacy", description: "Legacy techniques and compatibility", filePath: "/virtual/legacy/SKILL.md", baseDir: "/virtual/legacy", sourceInfo: createSyntheticSourceInfo("/virtual/legacy/SKILL.md", { source: "shadowrun" }), disableModelInvocation: false },
	
	// Network (8 skills)
	{ name: "container-escapes", description: "Container escape techniques (Docker, Kubernetes)", filePath: "/virtual/network/container-escapes/SKILL.md", baseDir: "/virtual/network/container-escapes", sourceInfo: createSyntheticSourceInfo("/virtual/network/container-escapes/SKILL.md", { source: "shadowrun" }), disableModelInvocation: false },
	{ name: "database-enumeration", description: "Database enumeration and exploitation", filePath: "/virtual/network/database-enumeration/SKILL.md", baseDir: "/virtual/network/database-enumeration", sourceInfo: createSyntheticSourceInfo("/virtual/network/database-enumeration/SKILL.md", { source: "shadowrun" }), disableModelInvocation: false },
	{ name: "infrastructure-enumeration", description: "Infrastructure enumeration and mapping", filePath: "/virtual/network/infrastructure-enumeration/SKILL.md", baseDir: "/virtual/network/infrastructure-enumeration", sourceInfo: createSyntheticSourceInfo("/virtual/network/infrastructure-enumeration/SKILL.md", { source: "shadowrun" }), disableModelInvocation: false },
	{ name: "network-recon", description: "Network reconnaissance and port scanning with nmap", filePath: "/virtual/network/network-recon/SKILL.md", baseDir: "/virtual/network/network-recon", sourceInfo: createSyntheticSourceInfo("/virtual/network/network-recon/SKILL.md", { source: "shadowrun" }), disableModelInvocation: false },
	{ name: "pivoting-tunneling", description: "Pivoting and tunneling techniques", filePath: "/virtual/network/pivoting-tunneling/SKILL.md", baseDir: "/virtual/network/pivoting-tunneling", sourceInfo: createSyntheticSourceInfo("/virtual/network/pivoting-tunneling/SKILL.md", { source: "shadowrun" }), disableModelInvocation: false },
	{ name: "remote-access-enumeration", description: "Remote access enumeration (RDP, SSH, VNC)", filePath: "/virtual/network/remote-access-enumeration/SKILL.md", baseDir: "/virtual/network/remote-access-enumeration", sourceInfo: createSyntheticSourceInfo("/virtual/network/remote-access-enumeration/SKILL.md", { source: "shadowrun" }), disableModelInvocation: false },
	{ name: "smb-enumeration", description: "SMB enumeration and exploitation", filePath: "/virtual/network/smb-enumeration/SKILL.md", baseDir: "/virtual/network/smb-enumeration", sourceInfo: createSyntheticSourceInfo("/virtual/network/smb-enumeration/SKILL.md", { source: "shadowrun" }), disableModelInvocation: false },
	{ name: "smb-exploitation", description: "SMB exploitation techniques", filePath: "/virtual/network/smb-exploitation/SKILL.md", baseDir: "/virtual/network/smb-exploitation", sourceInfo: createSyntheticSourceInfo("/virtual/network/smb-exploitation/SKILL.md", { source: "shadowrun" }), disableModelInvocation: false },
	{ name: "xmpp-enumeration", description: "XMPP enumeration and exploitation", filePath: "/virtual/network/xmpp-enumeration/SKILL.md", baseDir: "/virtual/network/xmpp-enumeration", sourceInfo: createSyntheticSourceInfo("/virtual/network/xmpp-enumeration/SKILL.md", { source: "shadowrun" }), disableModelInvocation: false },
	
	// Privilege escalation (11 skills)
	{ name: "linux-cron-service-abuse", description: "Linux cron and service abuse", filePath: "/virtual/privesc/linux-cron-service-abuse/SKILL.md", baseDir: "/virtual/privesc/linux-cron-service-abuse", sourceInfo: createSyntheticSourceInfo("/virtual/privesc/linux-cron-service-abuse/SKILL.md", { source: "shadowrun" }), disableModelInvocation: false },
	{ name: "linux-discovery", description: "Linux privilege escalation discovery", filePath: "/virtual/privesc/linux-discovery/SKILL.md", baseDir: "/virtual/privesc/linux-discovery", sourceInfo: createSyntheticSourceInfo("/virtual/privesc/linux-discovery/SKILL.md", { source: "shadowrun" }), disableModelInvocation: false },
	{ name: "linux-file-path-abuse", description: "Linux file path abuse and PATH hijacking", filePath: "/virtual/privesc/linux-file-path-abuse/SKILL.md", baseDir: "/virtual/privesc/linux-file-path-abuse", sourceInfo: createSyntheticSourceInfo("/virtual/privesc/linux-file-path-abuse/SKILL.md", { source: "shadowrun" }), disableModelInvocation: false },
	{ name: "linux-kernel-exploits", description: "Linux kernel exploits", filePath: "/virtual/privesc/linux-kernel-exploits/SKILL.md", baseDir: "/virtual/privesc/linux-kernel-exploits", sourceInfo: createSyntheticSourceInfo("/virtual/privesc/linux-kernel-exploits/SKILL.md", { source: "shadowrun" }), disableModelInvocation: false },
	{ name: "linux-sudo-suid-capabilities", description: "Linux sudo, SUID, and capabilities abuse", filePath: "/virtual/privesc/linux-sudo-suid-capabilities/SKILL.md", baseDir: "/virtual/privesc/linux-sudo-suid-capabilities", sourceInfo: createSyntheticSourceInfo("/virtual/privesc/linux-sudo-suid-capabilities/SKILL.md", { source: "shadowrun" }), disableModelInvocation: false },
	
	// Web (remaining skills)
	{ name: "web-discovery", description: "Web application discovery and enumeration", filePath: "/virtual/web/web-discovery/SKILL.md", baseDir: "/virtual/web/web-discovery", sourceInfo: createSyntheticSourceInfo("/virtual/web/web-discovery/SKILL.md", { source: "shadowrun" }), disableModelInvocation: false },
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