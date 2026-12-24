// Usage: node scripts/check-spec.ts [previous commit]. Checks the commits after it, or the whole history when it isn't in the clone.
import { execFileSync, spawnSync } from "node:child_process";

const SKIP_MARKER = "[no-spec]";

const runGit = (...args: string[]) => execFileSync("git", args, { encoding: "utf8" });

const isKnownCommit = (commit: string) => spawnSync("git", ["cat-file", "-e", `${commit}^{commit}`]).status === 0;

const isMissingSpec = (commit: string) => {
	const files = runGit("diff-tree", "--root", "--no-commit-id", "--name-only", "--no-renames", "-r", "-z", commit).split("\0");
	const hasEngineChange = files.some((file) => file.startsWith("src/engine/"));
	const hasSpecChange = files.some((file) => file.startsWith("doc/spec/"));

	return hasEngineChange && !hasSpecChange && !runGit("log", "-1", "--format=%B", commit).includes(SKIP_MARKER);
};

const previousCommit = process.argv[2];
const range = previousCommit && isKnownCommit(previousCommit) ? `${previousCommit}..HEAD` : "HEAD";
const commits = runGit("rev-list", "--no-merges", "--reverse", range).split("\n").filter(Boolean);
const failedCommits = commits.filter(isMissingSpec);

for (const commit of failedCommits) {
	const summary = runGit("log", "-1", "--format=%h %s", commit).trim();
	console.error(`${summary}: changes src/engine/ without doc/spec/. Update the spec, or put ${SKIP_MARKER} in the commit message.`);
}

if (failedCommits.length > 0) process.exitCode = 1;
else console.log(`Spec check passed for ${commits.length} commits`);
