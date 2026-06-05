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

export function useSimulationController(initialFloorCount = 5) {
  const [simulation, setSimulation] = useState<SimulationState>(() => createInitialSimulation(initialFloorCount));
  const [selectedFloorCount, setSelectedFloorCount] = useState(initialFloorCount);

  const advanceTick = useEffectEvent(() => {
    setSimulation((previous) => stopWhenSettled(advanceSimulation(previous)));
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
    setSimulation((previous) => applyRequest(previous, event));
  }

  function play() {
    setSimulation((previous) => ({
      ...previous,
      isPlaying: true
    }));
  }

  function pause() {
    setSimulation((previous) => ({
      ...previous,
      isPlaying: false
    }));
  }

  function step() {
    setSimulation((previous) => stopWhenSettled(advanceSimulation({ ...previous, isPlaying: false })));
  }

  function reset() {
    setSimulation({
      ...createInitialSimulation(selectedFloorCount),
      eventLog: [`Reset to ${selectedFloorCount} floors`],
      lastDecisionReason: `Reset to ${selectedFloorCount} floors`
    });
  }

  function changeFloorCount(floorCount: number) {
    setSelectedFloorCount(floorCount);
    setSimulation({
      ...createInitialSimulation(floorCount),
      eventLog: [`Floor count changed to ${floorCount}`],
      lastDecisionReason: `Floor count changed to ${floorCount} floors`
    });
  }

  return {
    simulation,
    selectedFloorCount,
    setSelectedFloorCount: changeFloorCount,
    pressRequest,
    play,
    pause,
    step,
    reset
  };
}
