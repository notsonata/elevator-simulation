import type { RequestMap } from '../engine/simulation';

type CabinPanelProps = {
  floorCount: number;
  cabin: RequestMap;
  onCabinRequest: (floor: number) => void;
};

export function CabinPanel({ floorCount, cabin, onCabinRequest }: CabinPanelProps) {
  const floors = Array.from({ length: floorCount }, (_, index) => floorCount - index);

  return (
    <section className="panel">
      <div className="panel__header">
        <span className="panel__title">Cabin panel</span>
      </div>

      <div className="cabin-grid">
        {floors.map((floor) => (
          <button
            aria-label={`Cabin floor ${floor} request`}
            aria-pressed={cabin[floor]}
            className={cabin[floor] ? 'cabin-button is-active' : 'cabin-button'}
            key={floor}
            onClick={() => onCabinRequest(floor)}
            type="button"
          >
            {floor}
          </button>
        ))}
      </div>
    </section>
  );
}
