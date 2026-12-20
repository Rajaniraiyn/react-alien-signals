# React Alien Signals

[![CI](https://img.shields.io/github/actions/workflow/status/Rajaniraiyn/react-alien-signals/ci.yml?branch=main&label=CI)](https://github.com/Rajaniraiyn/react-alien-signals/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/react-alien-signals)](https://www.npmjs.com/package/react-alien-signals)
[![License](https://img.shields.io/github/license/Rajaniraiyn/react-alien-signals)](https://github.com/Rajaniraiyn/react-alien-signals/blob/main/LICENSE)

Read and update Alien Signals in React 18+ with shared subscriptions and SSR support.

[API](https://react-alien-signals.rajaniraiyn.dev/) · [Guide](https://github.com/Rajaniraiyn/react-alien-signals/blob/main/GUIDE.md) · [npm](https://www.npmjs.com/package/react-alien-signals)

## Install

```sh
bun add react-alien-signals alien-signals@^3.2.1
```

## Use a signal

```tsx
import { useLocalSignal, useSignal } from "react-alien-signals";

export function Counter() {
  const count = useLocalSignal(0);
  const [value, set] = useSignal(count);
  return <button onClick={() => set(n => n + 1)}>{value}</button>;
}
```

Use `createSignal` for a shared source, `useSignalValue` for readers and `useSetSignal` for writers. Import primitives from `react-alien-signals/core` in server-only modules. Keep user data scoped to each request.

## Agent skill

```sh
bunx --bun skills add Rajaniraiyn/react-alien-signals --skill react-alien-signals
```

Starting with 0.5.1, run `bunx --bun skills sync` to discover the bundled skill from an installed dependency.

[Skill instructions](https://github.com/Rajaniraiyn/react-alien-signals/blob/main/skills/react-alien-signals/SKILL.md) · [Contributing](https://github.com/Rajaniraiyn/react-alien-signals/blob/main/CONTRIBUTING.md) · [MIT](https://github.com/Rajaniraiyn/react-alien-signals/blob/main/LICENSE)
