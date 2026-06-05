import {
  getNextPlannedFloor,
  type RequestMap,
  type SimulationState
} from '../engine/simulation';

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
};

export function StatusPanel({ simulation }: StatusPanelProps) {
  const nextStop = getNextPlannedFloor(simulation);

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
      </div>

      <div className="request-summary">
        <div className="summary-line">Cabin: {formatRequestedFloors(simulation.cabin)}</div>
        <div className="summary-line">Hall up: {formatRequestedFloors(simulation.hallUp)}</div>
        <div className="summary-line">Hall down: {formatRequestedFloors(simulation.hallDown)}</div>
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
