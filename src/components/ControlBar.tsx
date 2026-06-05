type ControlBarProps = {
  isPlaying: boolean;
  hasNpcSimulation: boolean;
  selectedFloorCount: number;
  onRunSimulation: () => void;
  onPlay: () => void;
  onPause: () => void;
  onStep: () => void;
  onReset: () => void;
  onFloorCountChange: (floorCount: number) => void;
};

export function ControlBar({
  isPlaying,
  hasNpcSimulation,
  selectedFloorCount,
  onRunSimulation,
  onPlay,
  onPause,
  onStep,
  onReset,
  onFloorCountChange
}: ControlBarProps) {
  return (
    <section className="panel">
      <div className="panel__header">
        <span className="panel__title">Simulation controls</span>
      </div>

      <div className="control-stack">
        <button
          aria-label="Run NPC simulation"
          className="control-button control-button--primary control-button--wide"
          onClick={onRunSimulation}
          type="button"
        >
          {hasNpcSimulation ? 'Restart Simulation' : 'Run Simulation'}
        </button>

        <div className="control-row">
          <button
            aria-label={isPlaying ? 'Pause simulation' : 'Play simulation'}
            className="control-button"
            onClick={isPlaying ? onPause : onPlay}
            type="button"
          >
            {isPlaying ? 'Pause' : 'Play'}
          </button>
          <button
            aria-label="Advance one tick"
            className="control-button"
            disabled={isPlaying}
            onClick={onStep}
            type="button"
          >
            Step
          </button>
          <button
            aria-label="Reset simulation"
            className="control-button"
            onClick={onReset}
            type="button"
          >
            Reset
          </button>
        </div>

        <div className="floor-select">
          <label className="floor-select__label" htmlFor="floor-count">
            Floor count
          </label>
          <select
            aria-label="Floor count"
            className="floor-select__input"
            id="floor-count"
            onChange={(event) => onFloorCountChange(Number(event.target.value))}
            value={selectedFloorCount}
          >
            {Array.from({ length: 10 }, (_, index) => index + 3).map((floorCount) => (
              <option key={floorCount} value={floorCount}>
                {floorCount}
              </option>
            ))}
          </select>
        </div>

        <p className="panel__note">
          Active floors: {selectedFloorCount}. Autonomous mode keeps 5 NPC riders making trips.
        </p>
      </div>
    </section>
  );
}
