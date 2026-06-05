import { BuildingView } from './components/BuildingView';
import { CabinPanel } from './components/CabinPanel';
import { ControlBar } from './components/ControlBar';
import { NpcPanel } from './components/NpcPanel';
import { StatusPanel } from './components/StatusPanel';
import { countRidingNpcs, countWaitingNpcsByFloor } from './engine/npcs';
import { useSimulationController } from './hooks/useSimulationController';

function App() {
  const {
    simulation,
    npcSimulation,
    capacityLimitEnabled,
    selectedFloorCount,
    setSelectedFloorCount,
    setCapacityLimitEnabled,
    pressRequest,
    runSimulation,
    play,
    pause,
    step,
    reset
  } = useSimulationController();
  const waitingByFloor = countWaitingNpcsByFloor(npcSimulation, simulation.floorCount);
  const ridingCount = countRidingNpcs(npcSimulation);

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
        <StatusPanel
          capacityLimitEnabled={capacityLimitEnabled}
          npcSimulation={npcSimulation}
          simulation={simulation}
        />

        <BuildingView
          currentFloor={simulation.currentFloor}
          floorCount={simulation.floorCount}
          hallDown={simulation.hallDown}
          hallUp={simulation.hallUp}
          onHallRequest={(type, floor) => pressRequest({ type, floor })}
          ridingCount={ridingCount}
          state={simulation.state}
          waitingByFloor={waitingByFloor}
        />

        <div className="app-side-column">
          <ControlBar
            capacityLimitEnabled={capacityLimitEnabled}
            hasNpcSimulation={npcSimulation.active}
            isPlaying={simulation.isPlaying}
            onCapacityLimitChange={setCapacityLimitEnabled}
            onFloorCountChange={setSelectedFloorCount}
            onPause={pause}
            onPlay={play}
            onReset={reset}
            onRunSimulation={runSimulation}
            onStep={step}
            selectedFloorCount={selectedFloorCount}
          />

          <CabinPanel
            cabin={simulation.cabin}
            floorCount={simulation.floorCount}
            onCabinRequest={(floor) => pressRequest({ type: 'PRESS_CABIN', floor })}
          />

          <NpcPanel npcSimulation={npcSimulation} />
        </div>
      </main>
    </div>
  );
}

export default App;
