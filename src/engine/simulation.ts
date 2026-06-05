export type Direction = 'IDLE' | 'UP' | 'DOWN';
export type MotionState =
  | 'IDLE'
  | 'MOVING_UP'
  | 'MOVING_DOWN'
  | 'DOOR_OPENING'
  | 'DOOR_OPEN'
  | 'DOOR_CLOSING';
export type RequestType = 'CABIN' | 'HALL_UP' | 'HALL_DOWN';
export type SimulationEvent = {
  type: 'PRESS_CABIN' | 'PRESS_HALL_UP' | 'PRESS_HALL_DOWN';
  floor: number;
};

export type RequestMap = Record<number, boolean>;

export type SimulationState = {
  floorCount: number;
  currentFloor: number;
  direction: Direction;
  state: MotionState;
  lastNonIdleDirection: Exclude<Direction, 'IDLE'>;
  cabin: RequestMap;
  hallUp: RequestMap;
  hallDown: RequestMap;
  tickIndex: number;
  phaseTicksRemaining: number;
  isPlaying: boolean;
  lastDecisionReason: string;
  eventLog: string[];
};

export const FLOOR_TRAVEL_TICKS = 1;
export const DOOR_OPENING_TICKS = 1;
export const DOOR_OPEN_TICKS = 2;
export const DOOR_CLOSING_TICKS = 1;
export const AUTOPLAY_INTERVAL_MS = 600;

const MAX_LOG_ITEMS = 24;

function createRequestMap(floorCount: number): RequestMap {
  const entries = Array.from({ length: floorCount }, (_, index) => [index + 1, false]);
  return Object.fromEntries(entries);
}

function clampFloorCount(floorCount: number): number {
  return Math.min(12, Math.max(3, Math.floor(floorCount || 5)));
}

function appendEventLog(state: SimulationState, message: string): SimulationState {
  return {
    ...state,
    eventLog: [...state.eventLog, message].slice(-MAX_LOG_ITEMS)
  };
}

export function recordSimulationEvent(
  state: SimulationState,
  message: string
): SimulationState {
  return appendEventLog(state, message);
}

function setDecision(state: SimulationState, message: string): SimulationState {
  return {
    ...appendEventLog(state, message),
    lastDecisionReason: message
  };
}

function requestLabel(
  eventType: SimulationEvent['type']
): 'cabin' | 'hallUp' | 'hallDown' {
  switch (eventType) {
    case 'PRESS_CABIN':
      return 'cabin';
    case 'PRESS_HALL_UP':
      return 'hallUp';
    case 'PRESS_HALL_DOWN':
      return 'hallDown';
  }
}

function isValidFloor(state: SimulationState, floor: number): boolean {
  return Number.isInteger(floor) && floor >= 1 && floor <= state.floorCount;
}

function hasAnyRequestsAnywhere(state: SimulationState): boolean {
  return (
    Object.values(state.cabin).some(Boolean) ||
    Object.values(state.hallUp).some(Boolean) ||
    Object.values(state.hallDown).some(Boolean)
  );
}

export function hasPendingRequests(state: SimulationState): boolean {
  return hasAnyRequestsAnywhere(state);
}

function startDoorOpening(state: SimulationState, message: string): SimulationState {
  return setDecision(
    {
      ...state,
      state: 'DOOR_OPENING',
      phaseTicksRemaining: DOOR_OPENING_TICKS
    },
    message
  );
}

function startMoving(
  state: SimulationState,
  direction: Exclude<Direction, 'IDLE'>,
  message: string
): SimulationState {
  return setDecision(
    {
      ...state,
      direction,
      state: direction === 'UP' ? 'MOVING_UP' : 'MOVING_DOWN',
      phaseTicksRemaining: FLOOR_TRAVEL_TICKS,
      lastNonIdleDirection: direction
    },
    message
  );
}

function countAbove(state: SimulationState, floor: number): boolean {
  for (let current = floor + 1; current <= state.floorCount; current += 1) {
    if (state.cabin[current] || state.hallUp[current] || state.hallDown[current]) {
      return true;
    }
  }
  return false;
}

function countBelow(state: SimulationState, floor: number): boolean {
  for (let current = floor - 1; current >= 1; current -= 1) {
    if (state.cabin[current] || state.hallUp[current] || state.hallDown[current]) {
      return true;
    }
  }
  return false;
}

export function hasAnyAbove(state: SimulationState, floor = state.currentFloor): boolean {
  return countAbove(state, floor);
}

export function hasAnyBelow(state: SimulationState, floor = state.currentFloor): boolean {
  return countBelow(state, floor);
}

export function hasAnyAt(state: SimulationState, floor = state.currentFloor): boolean {
  return Boolean(state.cabin[floor] || state.hallUp[floor] || state.hallDown[floor]);
}

export function shouldStopUp(state: SimulationState, floor = state.currentFloor): boolean {
  return Boolean(
    state.cabin[floor] || state.hallUp[floor] || (state.hallDown[floor] && !hasAnyAbove(state, floor))
  );
}

export function shouldStopDown(state: SimulationState, floor = state.currentFloor): boolean {
  return Boolean(
    state.cabin[floor] || state.hallDown[floor] || (state.hallUp[floor] && !hasAnyBelow(state, floor))
  );
}

export function chooseIdleDirection(state: SimulationState): Direction {
  if (hasAnyAt(state)) {
    return 'IDLE';
  }

  const hasAbove = hasAnyAbove(state);
  const hasBelow = hasAnyBelow(state);

  if (hasAbove && !hasBelow) {
    return 'UP';
  }

  if (hasBelow && !hasAbove) {
    return 'DOWN';
  }

  if (!hasAbove && !hasBelow) {
    return 'IDLE';
  }

  let nearestDistance = Number.POSITIVE_INFINITY;
  const candidateDirections = new Set<Exclude<Direction, 'IDLE'>>();

  for (let floor = 1; floor <= state.floorCount; floor += 1) {
    if (!hasAnyAt(state, floor) || floor === state.currentFloor) {
      continue;
    }

    const distance = Math.abs(floor - state.currentFloor);
    const direction = floor > state.currentFloor ? 'UP' : 'DOWN';

    if (distance < nearestDistance) {
      nearestDistance = distance;
      candidateDirections.clear();
      candidateDirections.add(direction);
    } else if (distance === nearestDistance) {
      candidateDirections.add(direction);
    }
  }

  if (candidateDirections.size === 1) {
    return [...candidateDirections][0];
  }

  if (candidateDirections.has(state.lastNonIdleDirection)) {
    return state.lastNonIdleDirection;
  }

  return 'UP';
}

export function clearServedRequests(
  state: SimulationState,
  direction: Direction,
  floor = state.currentFloor
): SimulationState {
  const nextState: SimulationState = {
    ...state,
    cabin: { ...state.cabin },
    hallUp: { ...state.hallUp },
    hallDown: { ...state.hallDown }
  };

  nextState.cabin[floor] = false;

  if (direction === 'UP') {
    nextState.hallUp[floor] = false;
    if (!hasAnyAbove(state, floor)) {
      nextState.hallDown[floor] = false;
    }
    return nextState;
  }

  if (direction === 'DOWN') {
    nextState.hallDown[floor] = false;
    if (!hasAnyBelow(state, floor)) {
      nextState.hallUp[floor] = false;
    }
    return nextState;
  }

  nextState.hallUp[floor] = false;
  nextState.hallDown[floor] = false;
  return nextState;
}

function hasServiceableCurrentFloorRequest(state: SimulationState): boolean {
  if (state.direction === 'UP') {
    return shouldStopUp(state, state.currentFloor);
  }

  if (state.direction === 'DOWN') {
    return shouldStopDown(state, state.currentFloor);
  }

  return hasAnyAt(state, state.currentFloor);
}

export function getNextPlannedFloor(state: SimulationState): number | null {
  if (hasAnyAt(state)) {
    return state.currentFloor;
  }

  const direction =
    state.direction === 'IDLE'
      ? chooseIdleDirection(state)
      : state.direction;

  if (direction === 'UP') {
    for (let floor = state.currentFloor + 1; floor <= state.floorCount; floor += 1) {
      if (shouldStopUp(state, floor)) {
        return floor;
      }
    }

    for (let floor = state.currentFloor - 1; floor >= 1; floor -= 1) {
      if (shouldStopDown(state, floor)) {
        return floor;
      }
    }

    return null;
  }

  if (direction === 'DOWN') {
    for (let floor = state.currentFloor - 1; floor >= 1; floor -= 1) {
      if (shouldStopDown(state, floor)) {
        return floor;
      }
    }

    for (let floor = state.currentFloor + 1; floor <= state.floorCount; floor += 1) {
      if (shouldStopUp(state, floor)) {
        return floor;
      }
    }
  }

  return null;
}

function describeStopUp(state: SimulationState, floor: number): string {
  if (state.cabin[floor]) {
    return 'cabin request';
  }

  if (state.hallUp[floor]) {
    return 'hallUp request';
  }

  return 'turnaround hallDown request';
}

function describeStopDown(state: SimulationState, floor: number): string {
  if (state.cabin[floor]) {
    return 'cabin request';
  }

  if (state.hallDown[floor]) {
    return 'hallDown request';
  }

  return 'turnaround hallUp request';
}

function describeSkipUp(state: SimulationState, floor: number): string {
  if (state.hallDown[floor] && !state.cabin[floor] && !state.hallUp[floor]) {
    return `Skipping ${floor}: hallDown only while moving up`;
  }

  return `Continuing up from ${floor}: requests remain above`;
}

function describeSkipDown(state: SimulationState, floor: number): string {
  if (state.hallUp[floor] && !state.cabin[floor] && !state.hallDown[floor]) {
    return `Skipping ${floor}: hallUp only while moving down`;
  }

  return `Continuing down from ${floor}: requests remain below`;
}

function resolveIdle(state: SimulationState): SimulationState {
  if (hasAnyAt(state)) {
    return startDoorOpening(state, `Opening at ${state.currentFloor}: request at current floor`);
  }

  if (!hasAnyRequestsAnywhere(state)) {
    return state;
  }

  const direction = chooseIdleDirection(state);

  if (direction === 'IDLE') {
    return state;
  }

  const side = direction === 'UP' ? 'above' : 'below';
  return startMoving(state, direction, `Starting ${direction.toLowerCase()}: pending request ${side}`);
}

function handleDoorClosing(state: SimulationState): SimulationState {
  if (hasServiceableCurrentFloorRequest(state)) {
    return startDoorOpening(state, `Reopening at ${state.currentFloor}: current-floor request`);
  }

  if (state.direction === 'UP' && hasAnyAbove(state)) {
    return startMoving(state, 'UP', 'Continuing up: requests remain above');
  }

  if (state.direction === 'DOWN' && hasAnyBelow(state)) {
    return startMoving(state, 'DOWN', 'Continuing down: requests remain below');
  }

  if (state.direction === 'UP' && hasAnyBelow(state)) {
    return startMoving(state, 'DOWN', 'Reversing: no requests remain above');
  }

  if (state.direction === 'DOWN' && hasAnyAbove(state)) {
    return startMoving(state, 'UP', 'Reversing: no requests remain below');
  }

  if (hasAnyRequestsAnywhere(state)) {
    return resolveIdle({
      ...state,
      direction: 'IDLE',
      state: 'IDLE',
      phaseTicksRemaining: 0
    });
  }

  return setDecision(
    {
      ...state,
      direction: 'IDLE',
      state: 'IDLE',
      phaseTicksRemaining: 0
    },
    'Idle: no pending requests'
  );
}

function advanceUpward(state: SimulationState): SimulationState {
  const arrivedFloor = Math.min(state.floorCount, state.currentFloor + 1);
  const arrivedState = {
    ...state,
    currentFloor: arrivedFloor
  };

  if (shouldStopUp(arrivedState, arrivedFloor)) {
    return startDoorOpening(
      arrivedState,
      `Stopping at ${arrivedFloor}: ${describeStopUp(arrivedState, arrivedFloor)}`
    );
  }

  if (hasAnyAbove(arrivedState, arrivedFloor)) {
    return setDecision(
      {
        ...arrivedState,
        state: 'MOVING_UP',
        direction: 'UP',
        phaseTicksRemaining: FLOOR_TRAVEL_TICKS,
        lastNonIdleDirection: 'UP'
      },
      describeSkipUp(arrivedState, arrivedFloor)
    );
  }

  if (hasAnyBelow(arrivedState, arrivedFloor)) {
    return startMoving(arrivedState, 'DOWN', 'Reversing: no requests remain above');
  }

  return setDecision(
    {
      ...arrivedState,
      direction: 'IDLE',
      state: 'IDLE',
      phaseTicksRemaining: 0
    },
    'Idle: no pending requests'
  );
}

function advanceDownward(state: SimulationState): SimulationState {
  const arrivedFloor = Math.max(1, state.currentFloor - 1);
  const arrivedState = {
    ...state,
    currentFloor: arrivedFloor
  };

  if (shouldStopDown(arrivedState, arrivedFloor)) {
    return startDoorOpening(
      arrivedState,
      `Stopping at ${arrivedFloor}: ${describeStopDown(arrivedState, arrivedFloor)}`
    );
  }

  if (hasAnyBelow(arrivedState, arrivedFloor)) {
    return setDecision(
      {
        ...arrivedState,
        state: 'MOVING_DOWN',
        direction: 'DOWN',
        phaseTicksRemaining: FLOOR_TRAVEL_TICKS,
        lastNonIdleDirection: 'DOWN'
      },
      describeSkipDown(arrivedState, arrivedFloor)
    );
  }

  if (hasAnyAbove(arrivedState, arrivedFloor)) {
    return startMoving(arrivedState, 'UP', 'Reversing: no requests remain below');
  }

  return setDecision(
    {
      ...arrivedState,
      direction: 'IDLE',
      state: 'IDLE',
      phaseTicksRemaining: 0
    },
    'Idle: no pending requests'
  );
}

export function createInitialSimulation(floorCount = 5): SimulationState {
  const totalFloors = clampFloorCount(floorCount);

  return {
    floorCount: totalFloors,
    currentFloor: 1,
    direction: 'IDLE',
    state: 'IDLE',
    lastNonIdleDirection: 'UP',
    cabin: createRequestMap(totalFloors),
    hallUp: createRequestMap(totalFloors),
    hallDown: createRequestMap(totalFloors),
    tickIndex: 0,
    phaseTicksRemaining: 0,
    isPlaying: false,
    lastDecisionReason: 'Idle: waiting for requests',
    eventLog: ['Idle: waiting for requests']
  };
}

export function applyRequest(
  state: SimulationState,
  event: SimulationEvent
): SimulationState {
  if (!isValidFloor(state, event.floor)) {
    return state;
  }

  const nextState: SimulationState = {
    ...state,
    cabin: { ...state.cabin },
    hallUp: { ...state.hallUp },
    hallDown: { ...state.hallDown }
  };

  const requestKey = requestLabel(event.type);
  const requestMap = nextState[requestKey];
  const wasActive = requestMap[event.floor];
  requestMap[event.floor] = true;

  if (
    event.floor === nextState.currentFloor &&
    nextState.state === 'DOOR_OPEN' &&
    hasServiceableCurrentFloorRequest(nextState)
  ) {
    return setDecision(
      {
        ...nextState,
        phaseTicksRemaining: DOOR_OPEN_TICKS
      },
      `Keeping doors open at ${event.floor}: current-floor request`
    );
  }

  if (
    event.floor === nextState.currentFloor &&
    nextState.state === 'DOOR_CLOSING' &&
    hasServiceableCurrentFloorRequest(nextState)
  ) {
    return startDoorOpening(nextState, `Reopening at ${event.floor}: current-floor request`);
  }

  if (wasActive) {
    return nextState;
  }

  if (nextState.state === 'IDLE') {
    return resolveIdle(nextState);
  }

  return appendEventLog(nextState, `Queued ${requestKey} request at ${event.floor}`);
}

export function advanceSimulation(state: SimulationState): SimulationState {
  const nextState: SimulationState = {
    ...state,
    tickIndex: state.tickIndex + 1
  };

  switch (nextState.state) {
    case 'IDLE':
      return resolveIdle(nextState);

    case 'DOOR_OPENING':
      return setDecision(
        clearServedRequests(
          {
            ...nextState,
            state: 'DOOR_OPEN',
            phaseTicksRemaining: DOOR_OPEN_TICKS
          },
          nextState.direction,
          nextState.currentFloor
        ),
        `Doors open at ${nextState.currentFloor}`
      );

    case 'DOOR_OPEN':
      if (nextState.phaseTicksRemaining > 1) {
        return {
          ...nextState,
          phaseTicksRemaining: nextState.phaseTicksRemaining - 1
        };
      }

      return setDecision(
        {
          ...nextState,
          state: 'DOOR_CLOSING',
          phaseTicksRemaining: DOOR_CLOSING_TICKS
        },
        `Closing doors at ${nextState.currentFloor}`
      );

    case 'DOOR_CLOSING':
      return handleDoorClosing(nextState);

    case 'MOVING_UP':
      return advanceUpward(nextState);

    case 'MOVING_DOWN':
      return advanceDownward(nextState);
  }
}
