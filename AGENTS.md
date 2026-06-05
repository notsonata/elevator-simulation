# AGENTS.md

## Project Context

This repository contains a single-page elevator logic simulator. The product is a client-only web app that teaches single-elevator collective/LOOK scheduling through a visual building view, live controls, and explicit decision logging.

## Tech Stack

- React
- Vite
- TypeScript
- Vitest
- React Testing Library
- npm

## Important Paths

- `src/engine/`: pure elevator simulation engine and selectors
- `src/hooks/`: playback/controller hooks
- `src/components/`: UI building blocks
- `src/`: app composition and styles
- `docs/`: project docs

## Commands

- `npm install`
- `npm run dev`
- `npm run build`
- `npm run lint`
- `npm run test`
- `npm run typecheck`

## Documentation Rules

- Keep docs concise and operational.
- Update `docs/tasks.md` when tracked work changes state.
- Update `docs/testing.md` if validation strategy or commands change.
- Update `docs/project-plan.md` only when behavior or scope changes materially.

## Testing Strategy

- Prefer engine-first TDD for scheduling and state-transition logic.
- Use targeted Vitest unit coverage for queue handling, stopping rules, and edge cases.
- Use React Testing Library smoke tests for UI rendering and control flows.
- Run `build`, `typecheck`, `lint`, and targeted tests before claiming completion.

## E2E Expectations

- Browser E2E is not required for the initial implementation.
- The first implementation should still support manual browser verification of play, pause, step, reset, and request entry flows.

## Done Criteria

A task is done only when:

1. Requested behavior is implemented.
2. Relevant tests and checks have been run, or skipped checks are explained.
3. Related docs are updated when behavior or workflow changed.
4. Final handoff lists changed files, verification performed, and any required follow-up.
