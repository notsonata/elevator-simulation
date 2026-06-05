import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import App from './App';

describe('App', () => {
  it('renders the simulator, runs the npc simulation, and applies floor-count changes immediately', async () => {
    const user = userEvent.setup();

    render(<App />);

    expect(screen.getByText('Elevator Logic Simulator')).toBeInTheDocument();
    expect(screen.getByText('Current floor')).toBeInTheDocument();
    expect(screen.getByLabelText('Elevator shaft stage')).toBeInTheDocument();
    expect(screen.getByLabelText('Capacity limit: 3 riders max')).toBeInTheDocument();
    expect(screen.getByLabelText('0 occupants inside elevator')).toBeInTheDocument();
    expect(screen.getByLabelText('Event log history')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Floor 3 up request' }));

    expect(screen.getByText(/hall up: 3/i)).toBeInTheDocument();

    const playButton = screen.getByRole('button', { name: 'Play simulation' });
    const stepButton = screen.getByRole('button', { name: 'Advance one tick' });

    await user.click(playButton);
    expect(screen.getByRole('button', { name: 'Pause simulation' })).toBeInTheDocument();
    expect(stepButton).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Pause simulation' }));
    expect(stepButton).toBeEnabled();

    await user.click(screen.getByLabelText('Capacity limit: 3 riders max'));
    expect(screen.getByText('3 max')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Run NPC simulation' }));

    expect(screen.getByText('NPC riders')).toBeInTheDocument();
    expect(screen.getByText('NPC 1')).toBeInTheDocument();
    expect(screen.getByText(/npc simulation started with 5 passengers/i)).toBeInTheDocument();
    expect(screen.getByText(/npc waiting: 5/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pause simulation' })).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Floor count'), '7');

    expect(screen.getByText('Floor 7')).toBeInTheDocument();
    expect(screen.getByText(/active floors: 7/i)).toBeInTheDocument();
    expect(screen.getByText(/floor count changed to 7 floors/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Run NPC simulation' })).toHaveTextContent(
      'Run Simulation'
    );
  });
});
