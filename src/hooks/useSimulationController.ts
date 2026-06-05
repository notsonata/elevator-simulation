import { useEffect, useEffectEvent, useState } from 'react';

import {
  AUTOPLAY_INTERVAL_MS,
  advanceSimulation,
  applyRequest,
  createInitialSimulation,
  hasAnyAbove,
  hasAnyAt,
  hasAnyBelow,
  hasPendingRequests,
  type SimulationEvent,
  type SimulationState
} from '../engine/simulation';
import {
  advanceNpcSimulation,
  createInactiveNpcSimulation,
  NPC_COUNT,
  startNpcSimulation,
  type NpcSimulationState
} from '../engine/npcs';

function stopWhenSettled(state: SimulationState): SimulationState {
  if (
    state.state === 'IDLE' &&
    !hasPendingRequests(state) &&
    !hasAnyAt(state) &&
    !hasAnyAbove(state) &&
    !hasAnyBelow(state)
  ) {
    return {
      ...state,
      isPlaying: false
    };
  }

  return state;
}

type ControllerWorld = {
  simulation: SimulationState;
  npcSimulation: NpcSimulationState;
  nextNpcSeed: number;
  capacityLimitEnabled: boolean;
};

function createControllerWorld(floorCount: number): ControllerWorld {
  return {
    simulation: createInitialSimulation(floorCount),
    npcSimulation: createInactiveNpcSimulation(),
    nextNpcSeed: 1,
    capacityLimitEnabled: false
  };
}

function advanceWorld(world: ControllerWorld): ControllerWorld {
  if (world.npcSimulation.active) {
    const nextWorld = advanceNpcSimulation(
      world.simulation,
      world.npcSimulation,
      world.capacityLimitEnabled ? 3 : NPC_COUNT
    );

    return {
      ...world,
      ...nextWorld
    };
  }

  return {
    ...world,
    simulation: stopWhenSettled(advanceSimulation(world.simulation))
  };
}

export function useSimulationController(initialFloorCount = 5) {
  const [world, setWorld] = useState<ControllerWorld>(() => createControllerWorld(initialFloorCount));
  const [selectedFloorCount, setSelectedFloorCount] = useState(initialFloorCount);
  const { simulation, npcSimulation, capacityLimitEnabled } = world;

  const advanceTick = useEffectEvent(() => {
    setWorld((previous) => advanceWorld(previous));
  });

  useEffect(() => {
    if (!simulation.isPlaying) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      advanceTick();
    }, AUTOPLAY_INTERVAL_MS);

    return () => {
      window.clearInterval(timer);
    };
  }, [advanceTick, simulation.isPlaying]);

  function pressRequest(event: SimulationEvent) {
    setWorld((previous) => ({
      ...previous,
      simulation: applyRequest(previous.simulation, event)
    }));
  }

  function play() {
    setWorld((previous) => ({
      ...previous,
      simulation: {
        ...previous.simulation,
        isPlaying: true
      }
    }));
  }

  function pause() {
    setWorld((previous) => ({
      ...previous,
      simulation: {
        ...previous.simulation,
        isPlaying: false
      }
    }));
  }

  function step() {
    setWorld((previous) => {
      const nextWorld = advanceWorld({
        ...previous,
        simulation: {
          ...previous.simulation,
          isPlaying: false
        }
      });

      return {
        ...nextWorld,
        simulation: {
          ...nextWorld.simulation,
          isPlaying: false
        }
      };
    });
  }

  function reset() {
    setWorld((previous) => ({
      ...previous,
      simulation: {
        ...createInitialSimulation(selectedFloorCount),
        eventLog: [`Reset to ${selectedFloorCount} floors`],
        lastDecisionReason: `Reset to ${selectedFloorCount} floors`
      },
      npcSimulation: createInactiveNpcSimulation()
    }));
  }

  function changeFloorCount(floorCount: number) {
    setSelectedFloorCount(floorCount);
    setWorld((previous) => ({
      ...previous,
      simulation: {
        ...createInitialSimulation(floorCount),
        eventLog: [`Floor count changed to ${floorCount}`],
        lastDecisionReason: `Floor count changed to ${floorCount} floors`
      },
      npcSimulation: createInactiveNpcSimulation()
    }));
  }

  function runSimulation() {
    setWorld((previous) => {
      const started = startNpcSimulation(
        createInitialSimulation(selectedFloorCount),
        previous.nextNpcSeed
      );

      return {
        simulation: {
          ...started.simulation,
          isPlaying: true
        },
        npcSimulation: started.npcSimulation,
        nextNpcSeed: previous.nextNpcSeed + 1,
        capacityLimitEnabled: previous.capacityLimitEnabled
      };
    });
  }

  function setCapacityLimitEnabled(nextValue: boolean) {
    setWorld((previous) => ({
      ...previous,
      capacityLimitEnabled: nextValue
    }));
  }

  return {
    simulation,
    npcSimulation,
    capacityLimitEnabled,
    selectedFloorCount,
    setSelectedFloorCount: changeFloorCount,
    setCapacityLimitEnabled,
    pressRequest,
    runSimulation,
    play,
    pause,
    step,
    reset
  };
}
