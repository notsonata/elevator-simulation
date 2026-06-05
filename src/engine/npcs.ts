import {
  advanceSimulation,
  applyRequest,
  recordSimulationEvent,
  type Direction,
  type SimulationState
} from './simulation';

export const NPC_COUNT = 5;

export type NpcPhase = 'DECIDING' | 'WAITING' | 'RIDING';

export type Npc = {
  id: number;
  currentFloor: number;
  targetFloor: number | null;
  phase: NpcPhase;
  cooldownTicks: number;
  tripsCompleted: number;
};

export type NpcSimulationState = {
  active: boolean;
  npcs: Npc[];
  seed: number;
};

type RandomResult = {
  seed: number;
  value: number;
};

function nextSeed(seed: number): number {
  return (seed * 1_664_525 + 1_013_904_223) >>> 0;
}

function randomInt(seed: number, min: number, max: number): RandomResult {
  const next = nextSeed(seed);
  const span = max - min + 1;
  return {
    seed: next,
    value: min + (next % span)
  };
}

function chooseDestination(
  currentFloor: number,
  floorCount: number,
  seed: number
): RandomResult {
  const result = randomInt(seed, 1, floorCount - 1);

  return {
    seed: result.seed,
    value: result.value >= currentFloor ? result.value + 1 : result.value
  };
}

function directionForTrip(origin: number, destination: number): Exclude<Direction, 'IDLE'> {
  return destination > origin ? 'UP' : 'DOWN';
}

function describeDirection(direction: Exclude<Direction, 'IDLE'>): string {
  return direction === 'UP' ? 'up' : 'down';
}

function createNpc(id: number, floorCount: number, seed: number): { npc: Npc; seed: number } {
  const startFloor = randomInt(seed, 1, floorCount);

  return {
    seed: startFloor.seed,
    npc: {
      id,
      currentFloor: startFloor.value,
      targetFloor: null,
      phase: 'DECIDING',
      cooldownTicks: 0,
      tripsCompleted: 0
    }
  };
}

function setNpcTarget(
  npc: Npc,
  floorCount: number,
  seed: number
): { npc: Npc; seed: number } {
  const destination = chooseDestination(npc.currentFloor, floorCount, seed);

  return {
    seed: destination.seed,
    npc: {
      ...npc,
      phase: 'WAITING',
      targetFloor: destination.value,
      cooldownTicks: 0
    }
  };
}

function syncRiders(npcs: Npc[], currentFloor: number): Npc[] {
  return npcs.map((npc) =>
    npc.phase === 'RIDING'
      ? {
          ...npc,
          currentFloor
        }
      : npc
  );
}

function canPlanTrip(npc: Npc, simulation: SimulationState): boolean {
  if (simulation.state === 'IDLE') {
    return true;
  }

  return npc.currentFloor !== simulation.currentFloor;
}

function planningRequestType(npc: Npc): 'PRESS_HALL_UP' | 'PRESS_HALL_DOWN' {
  return npc.targetFloor! > npc.currentFloor ? 'PRESS_HALL_UP' : 'PRESS_HALL_DOWN';
}

function hallRequestIsActive(state: SimulationState, npc: Npc): boolean {
  if (npc.targetFloor === null) {
    return false;
  }

  if (npc.targetFloor > npc.currentFloor) {
    return state.hallUp[npc.currentFloor];
  }

  return state.hallDown[npc.currentFloor];
}

function isDoorServingFloor(state: SimulationState): boolean {
  return state.state === 'DOOR_OPEN' || state.state === 'DOOR_OPENING';
}

function hallRequestWasServed(state: SimulationState, npc: Npc): boolean {
  if (npc.targetFloor === null) {
    return false;
  }

  if (!isDoorServingFloor(state) || npc.currentFloor !== state.currentFloor) {
    return false;
  }

  if (npc.targetFloor > npc.currentFloor) {
    return !state.hallUp[npc.currentFloor];
  }

  return !state.hallDown[npc.currentFloor];
}

function pickCooldown(seed: number): RandomResult {
  return randomInt(seed, 2, 5);
}

function planNpcTrips(
  simulation: SimulationState,
  npcSimulation: NpcSimulationState
): { simulation: SimulationState; npcSimulation: NpcSimulationState } {
  let nextSimulation = simulation;
  let nextSeed = npcSimulation.seed;
  const nextNpcs = npcSimulation.npcs.map((npc) => ({ ...npc }));

  for (let index = 0; index < nextNpcs.length; index += 1) {
    const npc = nextNpcs[index];

    if (npc.phase !== 'DECIDING') {
      continue;
    }

    if (npc.cooldownTicks > 0) {
      nextNpcs[index] = {
        ...npc,
        cooldownTicks: npc.cooldownTicks - 1
      };
      continue;
    }

    if (!canPlanTrip(npc, simulation)) {
      continue;
    }

    const planned = setNpcTarget(npc, simulation.floorCount, nextSeed);
    const direction = directionForTrip(planned.npc.currentFloor, planned.npc.targetFloor!);
    nextSeed = planned.seed;
    nextNpcs[index] = planned.npc;
    nextSimulation = applyRequest(nextSimulation, {
      type: planningRequestType(planned.npc),
      floor: planned.npc.currentFloor
    });
    nextSimulation = recordSimulationEvent(
      nextSimulation,
      `NPC ${planned.npc.id} wants floor ${planned.npc.targetFloor} from ${planned.npc.currentFloor} (${describeDirection(direction)})`
    );
  }

  for (const npc of nextNpcs) {
    if (
      npc.phase === 'WAITING' &&
      !hallRequestIsActive(nextSimulation, npc) &&
      nextSimulation.currentFloor !== npc.currentFloor
    ) {
      nextSimulation = applyRequest(nextSimulation, {
        type: planningRequestType(npc),
        floor: npc.currentFloor
      });
    }
  }

  return {
    simulation: nextSimulation,
    npcSimulation: {
      ...npcSimulation,
      npcs: nextNpcs,
      seed: nextSeed
    }
  };
}

function processNpcStop(
  simulation: SimulationState,
  npcSimulation: NpcSimulationState,
  maxRiders: number
): { simulation: SimulationState; npcSimulation: NpcSimulationState } {
  let nextSimulation = simulation;
  let nextSeed = npcSimulation.seed;
  const nextNpcs = npcSimulation.npcs.map((npc) => ({ ...npc }));

  for (let index = 0; index < nextNpcs.length; index += 1) {
    const npc = nextNpcs[index];

    if (npc.phase === 'RIDING' && npc.targetFloor === simulation.currentFloor) {
      const cooldown = pickCooldown(nextSeed);
      nextSeed = cooldown.seed;
      nextNpcs[index] = {
        ...npc,
        currentFloor: simulation.currentFloor,
        targetFloor: null,
        phase: 'DECIDING',
        cooldownTicks: cooldown.value,
        tripsCompleted: npc.tripsCompleted + 1
      };
      nextSimulation = recordSimulationEvent(
        nextSimulation,
        `NPC ${npc.id} exited at floor ${simulation.currentFloor}`
      );
      continue;
    }
  }

  let occupiedRiders = nextNpcs.filter((npc) => npc.phase === 'RIDING').length;

  for (let index = 0; index < nextNpcs.length; index += 1) {
    const npc = nextNpcs[index];

    if (npc.phase === 'WAITING' && hallRequestWasServed(simulation, npc)) {
      if (occupiedRiders >= maxRiders) {
        nextSimulation = recordSimulationEvent(
          nextSimulation,
          `NPC ${npc.id} could not board at floor ${simulation.currentFloor}: capacity full (${maxRiders} max)`
        );
        continue;
      }

      nextNpcs[index] = {
        ...npc,
        currentFloor: simulation.currentFloor,
        phase: 'RIDING'
      };
      occupiedRiders += 1;
      nextSimulation = applyRequest(nextSimulation, {
        type: 'PRESS_CABIN',
        floor: npc.targetFloor!
      });
      nextSimulation = recordSimulationEvent(
        nextSimulation,
        `NPC ${npc.id} boarded at floor ${simulation.currentFloor} for floor ${npc.targetFloor}`
      );
    }
  }

  return {
    simulation: nextSimulation,
    npcSimulation: {
      ...npcSimulation,
      npcs: syncRiders(nextNpcs, simulation.currentFloor),
      seed: nextSeed
    }
  };
}

export function createInactiveNpcSimulation(): NpcSimulationState {
  return {
    active: false,
    npcs: [],
    seed: 1
  };
}

export function createNpcSimulation(
  floorCount: number,
  seed: number
): NpcSimulationState {
  let nextSeed = seed;
  const npcs: Npc[] = [];

  for (let id = 1; id <= NPC_COUNT; id += 1) {
    const created = createNpc(id, floorCount, nextSeed);
    nextSeed = created.seed;
    npcs.push(created.npc);
  }

  return {
    active: true,
    npcs,
    seed: nextSeed
  };
}

export function startNpcSimulation(
  simulation: SimulationState,
  seed: number
): { simulation: SimulationState; npcSimulation: NpcSimulationState } {
  const npcSimulation = createNpcSimulation(simulation.floorCount, seed);
  let nextSimulation = recordSimulationEvent(
    simulation,
    `NPC simulation started with ${NPC_COUNT} passengers`
  );

  const planned = planNpcTrips(nextSimulation, npcSimulation);
  nextSimulation = planned.simulation;

  return {
    simulation: nextSimulation,
    npcSimulation: planned.npcSimulation
  };
}

export function advanceNpcSimulation(
  simulation: SimulationState,
  npcSimulation: NpcSimulationState,
  maxRiders = NPC_COUNT
): { simulation: SimulationState; npcSimulation: NpcSimulationState } {
  const planned = planNpcTrips(simulation, npcSimulation);
  const advancedSimulation = advanceSimulation(planned.simulation);
  const syncedNpcSimulation = {
    ...planned.npcSimulation,
    npcs: syncRiders(planned.npcSimulation.npcs, advancedSimulation.currentFloor)
  };

  if (planned.simulation.state === 'DOOR_OPENING' && advancedSimulation.state === 'DOOR_OPEN') {
    return processNpcStop(advancedSimulation, syncedNpcSimulation, maxRiders);
  }

  return {
    simulation: advancedSimulation,
    npcSimulation: syncedNpcSimulation
  };
}

export function countWaitingNpcsByFloor(
  npcSimulation: NpcSimulationState,
  floorCount: number
): Record<number, number> {
  const counts = Object.fromEntries(
    Array.from({ length: floorCount }, (_, index) => [index + 1, 0])
  ) as Record<number, number>;

  for (const npc of npcSimulation.npcs) {
    if (npc.phase === 'WAITING') {
      counts[npc.currentFloor] += 1;
    }
  }

  return counts;
}

export function countRidingNpcs(npcSimulation: NpcSimulationState): number {
  return npcSimulation.npcs.filter((npc) => npc.phase === 'RIDING').length;
}
