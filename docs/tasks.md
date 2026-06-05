# Tasks

### [High] Build elevator simulator engine and UI

Implement the headless elevator engine, React teaching UI, playback controls, autonomous 5-NPC simulation mode, and verification coverage for the usable web app.

- **Files**: `src/`, project config, tests, docs
- **Context**: The repository is new and needs the first complete usable slice.
- **Status**: Done

### [Medium] Add optional elevator capacity limit

Add a UI toggle that caps NPC boarding at `3` riders when enabled, while keeping left-behind riders waiting and requeuing their hall calls after the elevator departs.

- **Files**: `src/engine`, `src/hooks`, `src/components`, `docs/`
- **Context**: The simulator now models passenger load constraints during autonomous runs.
- **Status**: Done
