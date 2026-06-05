import { BuildingView } from './components/BuildingView';
import { CabinPanel } from './components/CabinPanel';
import { ControlBar } from './components/ControlBar';
import { StatusPanel } from './components/StatusPanel';
import { useSimulationController } from './hooks/useSimulationController';

function App() {
  const {
    simulation,
    selectedFloorCount,
    setSelectedFloorCount,
    pressRequest,
    play,
    pause,
    step,
    reset
  } = useSimulationController();

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header__title-group">
          <span className="app-header__title">Elevator Logic Simulator</span>
          <span className="app-header__subtitle">
            Direction-first collective control with an outside building view
          </span>
        </div>
        <div className="app-header__state">{simulation.state.replaceAll('_', ' ')}</div>
      </header>

      <main className="app-grid">
        <StatusPanel simulation={simulation} />

        <BuildingView
          currentFloor={simulation.currentFloor}
          floorCount={simulation.floorCount}
          hallDown={simulation.hallDown}
          hallUp={simulation.hallUp}
          onHallRequest={(type, floor) => pressRequest({ type, floor })}
          state={simulation.state}
        />

        <div className="app-side-column">
          <ControlBar
            isPlaying={simulation.isPlaying}
            onFloorCountChange={setSelectedFloorCount}
            onPause={pause}
            onPlay={play}
            onReset={reset}
            onStep={step}
            selectedFloorCount={selectedFloorCount}
          />

          <CabinPanel
            cabin={simulation.cabin}
            floorCount={simulation.floorCount}
            onCabinRequest={(floor) => pressRequest({ type: 'PRESS_CABIN', floor })}
          />
        </div>
      </main>
    </div>
  );
}

export default App;
