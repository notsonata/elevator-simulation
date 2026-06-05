import { describe, expect, it } from 'vitest';

import {
  advanceSimulation,
  applyRequest,
  createInitialSimulation
} from './simulation';

describe('elevator engine', () => {
  it('opens immediately when the current floor is requested while idle', () => {
    const initialState = createInitialSimulation(5);

    const nextState = applyRequest(initialState, {
      type: 'PRESS_CABIN',
      floor: 1
    });

    expect(nextState.state).toBe('DOOR_OPENING');
    expect(nextState.direction).toBe('IDLE');
    expect(nextState.lastDecisionReason).toContain('current floor');
  });

  it('commits upward and skips a down-only hall call until turnaround', () => {
    let state = createInitialSimulation(5);

    state = applyRequest(state, { type: 'PRESS_HALL_UP', floor: 3 });
    state = applyRequest(state, { type: 'PRESS_HALL_DOWN', floor: 4 });
    state = applyRequest(state, { type: 'PRESS_HALL_UP', floor: 5 });

    expect(state.state).toBe('MOVING_UP');
    expect(state.direction).toBe('UP');

    state = advanceSimulation(state);
    expect(state.currentFloor).toBe(2);
    expect(state.state).toBe('MOVING_UP');

    state = advanceSimulation(state);
    expect(state.currentFloor).toBe(3);
    expect(state.state).toBe('DOOR_OPENING');
    expect(state.lastDecisionReason).toContain('Stopping at 3');

    state = advanceSimulation(state);
    state = advanceSimulation(state);
    state = advanceSimulation(state);
    state = advanceSimulation(state);
    state = advanceSimulation(state);

    expect(state.currentFloor).toBe(4);
    expect(state.state).toBe('MOVING_UP');
    expect(state.lastDecisionReason).toContain('Skipping 4');
  });

  it('does not reverse early when a nearer request appears behind the committed direction', () => {
    let state = createInitialSimulation(5);

    state = applyRequest(state, { type: 'PRESS_HALL_DOWN', floor: 5 });
    state = advanceSimulation(state);
    state = advanceSimulation(state);

    state = applyRequest(state, { type: 'PRESS_HALL_UP', floor: 1 });

    expect(state.direction).toBe('UP');
    expect(state.state).toBe('MOVING_UP');
  });

  it('does not reopen forever for an opposite-direction hall call deferred at the current floor', () => {
    let state = createInitialSimulation(5);

    state = applyRequest(state, { type: 'PRESS_HALL_UP', floor: 4 });
    state = applyRequest(state, { type: 'PRESS_HALL_DOWN', floor: 4 });
    state = applyRequest(state, { type: 'PRESS_HALL_UP', floor: 5 });

    state = advanceSimulation(state);
    state = advanceSimulation(state);
    state = advanceSimulation(state);

    expect(state.currentFloor).toBe(4);
    expect(state.state).toBe('DOOR_OPENING');
    expect(state.lastDecisionReason).toContain('Stopping at 4');

    state = advanceSimulation(state);
    state = advanceSimulation(state);
    state = advanceSimulation(state);

    expect(state.state).toBe('DOOR_CLOSING');

    state = advanceSimulation(state);

    expect(state.state).toBe('MOVING_UP');
    expect(state.direction).toBe('UP');
    expect(state.lastDecisionReason).toContain('Continuing up');
  });
});
