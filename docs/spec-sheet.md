# Elevator Logic Simulator Spec Sheet

## Overview

Single-elevator teaching simulator that demonstrates direction-first collective/`LOOK` scheduling with both manual requests and autonomous rider traffic.

The product is a client-only React web app with a headless simulation engine and an outside-building visualization.

## Core Configuration

- One elevator
- Configurable `3-12` floors
- Default floor count: `5`
- Fixed NPC rider count: `5`
- Optional capacity limit toggle with `3` riders maximum when enabled
- Default starting state: elevator at `Floor 1`, `IDLE`, no pending requests
- No backend, persistence, or multiplayer state

## Elevator State Model

### Direction

- `IDLE`
- `UP`
- `DOWN`

### Motion State

- `IDLE`
- `MOVING_UP`
- `MOVING_DOWN`
- `DOOR_OPENING`
- `DOOR_OPEN`
- `DOOR_CLOSING`

### Request Buckets

- `cabin[floor]`
- `hallUp[floor]`
- `hallDown[floor]`

Requests stay active until the engine serves them under the current movement rules.

## Timing Model

- Travel between adjacent floors: `1` tick
- Door opening: `1` tick
- Door dwell: `2` ticks
- Door closing: `1` tick
- Autoplay interval: `600ms`

The simulator is discrete and tick-based. It does not model acceleration, passenger load, or physical door obstruction.

## Scheduling Rules

### Dispatch While Idle

1. If the current floor already has a request, open immediately.
2. If requests exist only above, move `UP`.
3. If requests exist only below, move `DOWN`.
4. If requests exist on both sides, choose the nearest requested floor.
5. If distance ties, use the last non-idle direction.
6. If still tied, prefer `UP`.

### Upward Sweep

While moving `UP`, stop at floor `F` if any of these are true:

- `cabin[F]` is active
- `hallUp[F]` is active
- `hallDown[F]` is active and there are no pending requests above `F`

If only `hallDown[F]` exists and there is still work above, the elevator skips that floor and continues upward.

### Downward Sweep

While moving `DOWN`, stop at floor `F` if any of these are true:

- `cabin[F]` is active
- `hallDown[F]` is active
- `hallUp[F]` is active and there are no pending requests below `F`

If only `hallUp[F]` exists and there is still work below, the elevator skips that floor and continues downward.

### Direction Commitment

- Once moving, the elevator does not reverse because a newly created request is physically closer in the opposite direction.
- The elevator reverses only when no serviceable work remains ahead in the current direction.

### Request Clearing

At a served stop:

- Cabin request for that floor is cleared
- Matching hall request for the current sweep direction is cleared
- Opposite-direction hall request at the same floor is cleared only when that floor is the turnaround stop for that request

### Door Reopen Rule

The doors reopen or stay open only for a current-floor request that is serviceable in the elevator's present direction. Deferred opposite-direction hall calls do not trigger reopen loops.

## Manual Interaction Rules

- Hall `UP` and `DOWN` buttons can be pressed from the building view
- Cabin floor buttons can be pressed from the cabin panel
- Duplicate presses do not create duplicate requests
- Requests remain visibly lit until the engine clears them
- `Play`, `Pause`, `Step`, and `Reset` operate on the same simulation state
- Changing floor count rebuilds the simulation immediately with a fresh empty state

## NPC Simulation Rules

### Activation

- `Run Simulation` starts an autonomous run with exactly `5` NPC riders
- Starting a run resets the elevator simulation and seeds a fresh NPC world
- NPC mode begins autoplay immediately
- Capacity limiting applies only when the UI toggle is enabled

### NPC Lifecycle

Each NPC is always in one of these phases:

- `DECIDING`
- `WAITING`
- `RIDING`

### NPC Decision Logic

1. NPC begins on a floor
2. NPC chooses a destination different from its current floor
3. NPC presses the matching hall button at its origin floor
4. NPC waits until the elevator actually serves that floor
5. When the served stop opens, NPC boards and presses its cabin destination
6. NPC exits when the elevator reaches its destination
7. NPC waits a short cooldown, then chooses a new trip

NPCs do not create a new trip while the elevator is still occupying their current floor. This prevents artificial open/close loops during autonomous runs.

### Capacity Limit

- When the capacity toggle is off, up to all `5` NPC riders may share the elevator
- When the capacity toggle is on, only `3` NPC riders may ride at once
- If more riders are waiting than capacity allows, only the first available riders board during that served stop
- Left-behind riders remain in `WAITING` state
- Their hall call is restored after the elevator departs so they are not lost from the queue

## UI Surfaces

### Building View

- Outside-building shaft view
- Floor rows listed top to bottom
- Hall request buttons on each floor
- Elevator car showing current floor
- Waiting NPC count badge per floor
- Occupant dots inside the cabin

### Status Panel

- Current floor
- Direction
- Motion state
- Next stop
- Simulation mode: manual or NPC run
- Capacity: unlimited or `3 max`
- Pending cabin requests
- Pending hall-up requests
- Pending hall-down requests
- NPC waiting/riding/deciding counts
- Completed trip count
- Last decision text
- Scrollable event log

### Control Panel

- `Run Simulation`
- `Play` / `Pause`
- `Step`
- `Reset`
- Floor-count selector
- Capacity-limit checkbox for `3` riders maximum

### NPC Panel

- One card per NPC
- Current phase
- Current floor
- Target floor
- Trips completed

## Logging Requirements

The event log should explain meaningful actions such as:

- request queued
- direction chosen
- floor skipped
- stop served
- doors opened or closed
- direction reversed
- NPC trip chosen
- NPC boarded
- NPC blocked by full capacity
- NPC exited

The log is a teaching surface, not just a debug trace.

## Non-Goals

- Multiple elevators
- Realistic building traffic modeling
- Weight-based or dynamic occupancy constraints beyond the optional `3`-rider cap
- Emergency, fire, maintenance, or priority modes
- Persistence, save/load, or backend sync
- 3D or first-person elevator presentation

## Acceptance Summary

The simulator is considered correct when:

- The elevator follows direction-first `LOOK` behavior
- Opposite-direction hall calls wait until turnaround when appropriate
- New requests do not pull the elevator into an early reversal
- Current-floor reopen behavior does not loop on deferred calls
- `Run Simulation` produces autonomous rider traffic with 5 NPCs
- NPCs press hall and cabin requests through the same engine as manual input
- Optional capacity limiting prevents more than `3` NPC riders from boarding at once and preserves left-behind demand
- The UI clearly shows why the elevator moved, stopped, skipped, or reversed
