import {
  getNextPlannedFloor,
  type RequestMap,
  type SimulationState
} from '../engine/simulation';
import { countRidingNpcs, type NpcSimulationState } from '../engine/npcs';

function formatRequestedFloors(requests: RequestMap): string {
  const floors = Object.entries(requests)
    .filter(([, active]) => active)
    .map(([floor]) => Number(floor))
    .sort((left, right) => left - right);

  if (floors.length === 0) {
    return 'none';
  }

  return floors.join(', ');
}

type StatusPanelProps = {
  simulation: SimulationState;
  npcSimulation: NpcSimulationState;
  capacityLimitEnabled: boolean;
};

export function StatusPanel({ simulation, npcSimulation, capacityLimitEnabled }: StatusPanelProps) {
  const nextStop = getNextPlannedFloor(simulation);
  const waitingCount = npcSimulation.npcs.filter((npc) => npc.phase === 'WAITING').length;
  const ridingCount = countRidingNpcs(npcSimulation);
  const decidingCount = npcSimulation.npcs.filter((npc) => npc.phase === 'DECIDING').length;
  const completedTrips = npcSimulation.npcs.reduce((sum, npc) => sum + npc.tripsCompleted, 0);

  return (
    <section className="panel status-panel">
      <div className="panel__header">
        <span className="panel__title">Controller state</span>
      </div>

      <div className="status-grid">
        <div className="status-row">
          <span>Current floor</span>
          <strong>{simulation.currentFloor}</strong>
        </div>
        <div className="status-row">
          <span>Direction</span>
          <strong>{simulation.direction}</strong>
        </div>
        <div className="status-row">
          <span>Motion state</span>
          <strong>{simulation.state.replaceAll('_', ' ')}</strong>
        </div>
        <div className="status-row">
          <span>Next stop</span>
          <strong>{nextStop ?? 'none'}</strong>
        </div>
        <div className="status-row">
          <span>Simulation mode</span>
          <strong>{npcSimulation.active ? 'NPC run' : 'Manual'}</strong>
        </div>
        <div className="status-row">
          <span>Capacity</span>
          <strong>{capacityLimitEnabled ? '3 max' : 'unlimited'}</strong>
        </div>
      </div>

      <div className="request-summary">
        <div className="summary-line">Cabin: {formatRequestedFloors(simulation.cabin)}</div>
        <div className="summary-line">Hall up: {formatRequestedFloors(simulation.hallUp)}</div>
        <div className="summary-line">Hall down: {formatRequestedFloors(simulation.hallDown)}</div>
      </div>

      <div className="request-summary">
        <div className="summary-line">NPC waiting: {waitingCount}</div>
        <div className="summary-line">NPC riding: {ridingCount}</div>
        <div className="summary-line">NPC deciding: {decidingCount}</div>
        <div className="summary-line">Trips completed: {completedTrips}</div>
      </div>

      <div className="decision-block">
        <div className="decision-block__label">Last decision</div>
        <p>{simulation.lastDecisionReason}</p>
      </div>

      <div className="log-block">
        <div className="decision-block__label">Event log</div>
        <div aria-label="Event log history" className="log-scroll">
          <ol className="log-list">
            {[...simulation.eventLog].reverse().map((entry, index) => (
              <li key={`${entry}-${index}`}>{entry}</li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
