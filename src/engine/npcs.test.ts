import { describe, expect, it } from 'vitest';

import { advanceNpcSimulation, startNpcSimulation, type NpcSimulationState } from './npcs';
import { applyRequest, createInitialSimulation } from './simulation';

describe('npc simulation', () => {
  it('starts with five waiting riders who immediately choose trips', () => {
    const started = startNpcSimulation(createInitialSimulation(5), 1);

    expect(started.npcSimulation.active).toBe(true);
    expect(started.npcSimulation.npcs).toHaveLength(5);
    expect(started.npcSimulation.npcs.every((npc) => npc.phase === 'WAITING')).toBe(true);
    expect(started.npcSimulation.npcs.every((npc) => npc.targetFloor !== null)).toBe(true);
    expect(started.npcSimulation.npcs.every((npc) => npc.targetFloor !== npc.currentFloor)).toBe(true);
    expect(started.simulation.eventLog.some((entry) => entry.includes('NPC simulation started'))).toBe(
      true
    );
  });

  it('boards a waiting npc and presses the destination when the served stop opens', () => {
    const openingState = applyRequest(createInitialSimulation(5), {
      type: 'PRESS_HALL_UP',
      floor: 1
    });
    const npcSimulation: NpcSimulationState = {
      active: true,
      seed: 7,
      npcs: [
        {
          id: 1,
          currentFloor: 1,
          targetFloor: 4,
          phase: 'WAITING',
          cooldownTicks: 0,
          tripsCompleted: 0
        }
      ]
    };

    const next = advanceNpcSimulation(openingState, npcSimulation);

    expect(next.simulation.state).toBe('DOOR_OPEN');
    expect(next.npcSimulation.npcs[0].phase).toBe('RIDING');
    expect(next.simulation.cabin[4]).toBe(true);
    expect(next.simulation.eventLog.at(-1)).toContain('boarded at floor 1');
  });

  it('does not let an npc request a new trip before the elevator leaves that floor', () => {
    const closingState = {
      ...createInitialSimulation(5),
      currentFloor: 5,
      direction: 'UP' as const,
      lastNonIdleDirection: 'UP' as const,
      state: 'DOOR_CLOSING' as const,
      phaseTicksRemaining: 1
    };
    const npcSimulation: NpcSimulationState = {
      active: true,
      seed: 11,
      npcs: [
        {
          id: 1,
          currentFloor: 5,
          targetFloor: null,
          phase: 'DECIDING',
          cooldownTicks: 0,
          tripsCompleted: 1
        }
      ]
    };

    const next = advanceNpcSimulation(closingState, npcSimulation);

    expect(next.simulation.state).toBe('IDLE');
    expect(next.simulation.hallUp[5]).toBe(false);
    expect(next.simulation.hallDown[5]).toBe(false);
    expect(next.npcSimulation.npcs[0].phase).toBe('DECIDING');
  });

  it('boards at most three riders when the capacity limit is enabled', () => {
    const openingState = applyRequest(createInitialSimulation(5), {
      type: 'PRESS_HALL_UP',
      floor: 1
    });
    const npcSimulation: NpcSimulationState = {
      active: true,
      seed: 13,
      npcs: [
        {
          id: 1,
          currentFloor: 1,
          targetFloor: 5,
          phase: 'WAITING',
          cooldownTicks: 0,
          tripsCompleted: 0
        },
        {
          id: 2,
          currentFloor: 1,
          targetFloor: 5,
          phase: 'WAITING',
          cooldownTicks: 0,
          tripsCompleted: 0
        },
        {
          id: 3,
          currentFloor: 1,
          targetFloor: 5,
          phase: 'WAITING',
          cooldownTicks: 0,
          tripsCompleted: 0
        },
        {
          id: 4,
          currentFloor: 1,
          targetFloor: 5,
          phase: 'WAITING',
          cooldownTicks: 0,
          tripsCompleted: 0
        }
      ]
    };

    const next = advanceNpcSimulation(openingState, npcSimulation, 3);

    expect(next.npcSimulation.npcs.filter((npc) => npc.phase === 'RIDING')).toHaveLength(3);
    expect(next.npcSimulation.npcs.filter((npc) => npc.phase === 'WAITING')).toHaveLength(1);
    expect(next.simulation.eventLog.some((entry) => entry.includes('capacity full'))).toBe(true);
  });

  it('requeues a left-behind hall call after a full elevator departs', () => {
    let state = applyRequest(createInitialSimulation(5), {
      type: 'PRESS_HALL_UP',
      floor: 1
    });
    let npcSimulation: NpcSimulationState = {
      active: true,
      seed: 17,
      npcs: [
        {
          id: 1,
          currentFloor: 1,
          targetFloor: 5,
          phase: 'WAITING',
          cooldownTicks: 0,
          tripsCompleted: 0
        },
        {
          id: 2,
          currentFloor: 1,
          targetFloor: 5,
          phase: 'WAITING',
          cooldownTicks: 0,
          tripsCompleted: 0
        },
        {
          id: 3,
          currentFloor: 1,
          targetFloor: 5,
          phase: 'WAITING',
          cooldownTicks: 0,
          tripsCompleted: 0
        },
        {
          id: 4,
          currentFloor: 1,
          targetFloor: 5,
          phase: 'WAITING',
          cooldownTicks: 0,
          tripsCompleted: 0
        }
      ]
    };

    ({ simulation: state, npcSimulation } = advanceNpcSimulation(state, npcSimulation, 3));
    ({ simulation: state, npcSimulation } = advanceNpcSimulation(state, npcSimulation, 3));
    ({ simulation: state, npcSimulation } = advanceNpcSimulation(state, npcSimulation, 3));
    ({ simulation: state, npcSimulation } = advanceNpcSimulation(state, npcSimulation, 3));
    ({ simulation: state, npcSimulation } = advanceNpcSimulation(state, npcSimulation, 3));
    ({ simulation: state, npcSimulation } = advanceNpcSimulation(state, npcSimulation, 3));

    expect(state.currentFloor).toBeGreaterThan(1);
    expect(state.hallUp[1]).toBe(true);
    expect(npcSimulation.npcs.filter((npc) => npc.phase === 'WAITING')).toHaveLength(1);
  });
});
