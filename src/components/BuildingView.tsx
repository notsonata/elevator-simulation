import type { MotionState, RequestMap } from '../engine/simulation';

const ROW_HEIGHT = 84;
const ROW_GAP = 8;
const MAX_RIDERS = 5;

type BuildingViewProps = {
  floorCount: number;
  currentFloor: number;
  state: MotionState;
  hallUp: RequestMap;
  hallDown: RequestMap;
  waitingByFloor: Record<number, number>;
  ridingCount: number;
  onHallRequest: (type: 'PRESS_HALL_UP' | 'PRESS_HALL_DOWN', floor: number) => void;
};

export function BuildingView({
  floorCount,
  currentFloor,
  state,
  hallUp,
  hallDown,
  waitingByFloor,
  ridingCount,
  onHallRequest
}: BuildingViewProps) {
  const floors = Array.from({ length: floorCount }, (_, index) => floorCount - index);
  const shaftHeight = floorCount * ROW_HEIGHT + (floorCount - 1) * ROW_GAP;
  const carOffset = (floorCount - currentFloor) * (ROW_HEIGHT + ROW_GAP);

  return (
    <section className="panel building-panel">
      <div className="panel__header">
        <span className="panel__title">Building view</span>
        <span className="panel__meta">{state.replaceAll('_', ' ')}</span>
      </div>

      <div
        aria-label="Elevator shaft stage"
        className="shaft-stage"
        style={{ height: `${shaftHeight}px` }}
      >
        <div className="shaft">
          <div className="shaft__floors">
            {floors.map((floor) => (
              <div className="floor-row" key={floor}>
                <div className="floor-row__label-group">
                  <div className="floor-row__label">Floor {floor}</div>
                  {waitingByFloor[floor] > 0 ? (
                    <span className="floor-row__npc-badge">{waitingByFloor[floor]} waiting</span>
                  ) : null}
                </div>
                <div className="floor-row__calls">
                  {floor < floorCount ? (
                    <button
                      aria-label={`Floor ${floor} up request`}
                      aria-pressed={hallUp[floor]}
                      className={hallUp[floor] ? 'request-button is-active' : 'request-button'}
                      onClick={() => onHallRequest('PRESS_HALL_UP', floor)}
                      type="button"
                    >
                      Up
                    </button>
                  ) : (
                    <span className="request-placeholder" />
                  )}
                  {floor > 1 ? (
                    <button
                      aria-label={`Floor ${floor} down request`}
                      aria-pressed={hallDown[floor]}
                      className={hallDown[floor] ? 'request-button is-active' : 'request-button'}
                      onClick={() => onHallRequest('PRESS_HALL_DOWN', floor)}
                      type="button"
                    >
                      Down
                    </button>
                  ) : (
                    <span className="request-placeholder" />
                  )}
                </div>
                <div className="floor-row__lane" />
              </div>
            ))}
          </div>

          <div
            aria-label={`Elevator car at floor ${currentFloor}`}
            className="shaft__car"
            style={{ transform: `translateY(${carOffset}px)` }}
          >
            <span className="shaft__car-label">E</span>
            <span className="shaft__car-floor">{currentFloor}</span>
            <div
              aria-label={`${ridingCount} occupants inside elevator`}
              className="shaft__car-occupants"
            >
              {Array.from({ length: MAX_RIDERS }, (_, index) => (
                <span
                  aria-hidden="true"
                  className={
                    index < ridingCount ? 'shaft__car-dot shaft__car-dot--active' : 'shaft__car-dot'
                  }
                  key={index}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
