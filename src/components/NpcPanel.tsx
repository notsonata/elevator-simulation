import { NPC_COUNT, type NpcSimulationState } from '../engine/npcs';

type NpcPanelProps = {
  npcSimulation: NpcSimulationState;
};

function describeNpcStatus(phase: NpcSimulationState['npcs'][number]['phase']): string {
  switch (phase) {
    case 'DECIDING':
      return 'Choosing next trip';
    case 'WAITING':
      return 'Waiting for elevator';
    case 'RIDING':
      return 'Riding inside elevator';
  }
}

export function NpcPanel({ npcSimulation }: NpcPanelProps) {
  return (
    <section className="panel npc-panel">
      <div className="panel__header">
        <span className="panel__title">NPC riders</span>
        <span className="panel__meta">{NPC_COUNT} total</span>
      </div>

      {!npcSimulation.active ? (
        <p className="panel__note">
          Run simulation to spawn 5 autonomous riders who choose floors, call the elevator, board,
          and ride continuously.
        </p>
      ) : (
        <div className="npc-list">
          {npcSimulation.npcs.map((npc) => (
            <article className="npc-card" key={npc.id}>
              <div className="npc-card__header">
                <strong>NPC {npc.id}</strong>
                <span className={`npc-chip npc-chip--${npc.phase.toLowerCase()}`}>
                  {npc.phase.toLowerCase()}
                </span>
              </div>
              <div className="npc-card__line">{describeNpcStatus(npc.phase)}</div>
              <div className="npc-card__line">Current floor: {npc.currentFloor}</div>
              <div className="npc-card__line">
                Target floor: {npc.targetFloor ?? 'none'}
              </div>
              <div className="npc-card__line">Trips completed: {npc.tripsCompleted}</div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
