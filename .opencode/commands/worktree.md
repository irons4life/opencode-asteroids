---
description: Create a git worktree under .worktrees/
---

Create a git worktree. Do not take any further steps. Do not change directory.

**Name**
- If `$ARGUMENTS` is non-empty, use it as the worktree folder name. Sanitize to a safe slug: lowercase, hyphens, no path separators or `..`.
- If `$ARGUMENTS` is empty, derive a short kebab-case name from the work you are currently doing in this session (feature/task), not a random label.

**Run once from the repository root** (do not `cd` into the new tree):

```
git worktree add .worktrees/<name>
```

**Stop after that.** Do not change directory, do not move the session, do not install dependencies, do not start implementing in the new worktree. Report the created path.
