# Elevator Logic Simulator

## Summary

Build a client-only React web app that visualizes single-elevator collective/LOOK scheduling with configurable floors, live playback controls, and explicit reasoning for stops, skips, and reversals.

## Target User

- Students or reviewers trying to understand elevator control logic
- Developers validating queue behavior and state transitions

## Intended Outcome

Users can add hall and cabin requests, watch the elevator respond in real time, and understand why the controller continues, stops, skips, or reverses.

## In Scope

- One elevator
- Configurable `3-12` floors
- Hall up/down requests and cabin floor requests
- Tick-based motion and door phases
- Outside-building teaching view
- Live playback, pause, step, reset
- Status panel and decision log

## Out of Scope

- Multiple elevators
- Passenger simulation
- Realistic physics
- Persistence or backend
- Emergency/service/maintenance modes

## Primary Flows

1. Add requests from floors or the cabin panel.
2. Start or pause playback.
3. Step through one tick at a time.
4. Inspect why the engine stopped, skipped, or reversed.
5. Reset with a different floor count.

## Acceptance Criteria

- The engine follows direction-first LOOK scheduling.
- Opposite-direction requests do not cause early reversal.
- Current-floor requests reopen or extend doors when required.
- The UI keeps pending calls visibly active until served.
- The log explains meaningful controller decisions.
