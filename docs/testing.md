# Testing Strategy

## Validation Ladder

1. Engine unit tests for scheduling rules and state transitions
2. UI smoke tests for rendering and control flows
3. Typecheck
4. Lint
5. Production build

## Critical Flows

- Idle dispatch chooses the right initial direction
- Upward and downward sweeps stop only for serviceable requests
- Opposite-direction hall calls wait until turnaround
- Same-floor requests during door handling reopen or extend the stop
- Play, pause, step, and reset behave deterministically
- Run Simulation spawns 5 NPC riders that place hall calls automatically
- NPC riders board only when their served stop opens and press cabin destinations automatically
- Capacity limiting boards at most `3` NPC riders and requeues left-behind hall calls after departure

## Commands

- `npm run test`
- `npm run typecheck`
- `npm run lint`
- `npm run build`

## Test Boundaries

- Unit tests should cover the pure engine and selectors.
- UI tests should cover rendering, control wiring, and request highlighting.
- Do not add broad snapshot coverage.

## Known Limits

- Initial validation does not require browser E2E automation.
- Visual fidelity is verified manually in the browser for the first implementation.
