# Contributing

Use the Bun version in `package.json`.

```sh
bun install --frozen-lockfile
bun run typecheck
bun run compiler:check
bun test
bun run build
```

Run `bun run docs` for the API reference. For performance changes run
`bun run benchmark` several times and include your environment and results.

Keep pull requests focused. Include a regression test for changed behavior.
Update [the guide](GUIDE.md) and [agent skill](skills/react-alien-signals/SKILL.md)
when usage changes.

For a bug report, include a minimal reproduction, expected and actual behavior,
React and Alien Signals versions, and the runtime.
