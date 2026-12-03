import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ChargingForm } from '../components/ChargingForm';
import * as energyApi from '../api/energy';
import * as reservationApi from '../api/reservation';
import '@testing-library/jest-dom/vitest';

const mockWindow = {
    success: true,
    data: {
        from: '2026-06-17T13:00:00Z',
        to: '2026-06-17T14:00:00Z',
        cleanEnergyAvg: 65.9,
    },
};

describe('ChargingForm', () => {
    beforeEach(() => {
        vi.restoreAllMocks();
        // Domyślnie zwracamy pustą listę ładowarek, żeby 2. zapytanie nie rzucało błędu sieci
        vi.spyOn(reservationApi, 'getChargersForTimeinput').mockResolvedValue([]);
    });

    it('renders input between 1-6 and button (req 2)', () => {
        render(<ChargingForm onSelectCharger={vi.fn()} />);
        const input = screen.getByRole('spinbutton');
        expect(input).toHaveAttribute('min', '1');
        expect(input).toHaveAttribute('max', '6');
        expect(screen.getByRole('button', { name: /find best time/i })).toBeInTheDocument();
    });

    it('calls fetchOptimalWindow with entered hours on click (req 2a)', async () => {
        const user = userEvent.setup();
        const spy = vi.spyOn(energyApi, 'fetchOptimalWindow').mockResolvedValue(mockWindow);
        render(<ChargingForm onSelectCharger={vi.fn()} />);

        const input = screen.getByRole('spinbutton');
        await user.clear(input);
        await user.type(input, '3');
        await user.click(screen.getByRole('button', { name: /find best time/i }));

        await waitFor(() => {
            expect(spy).toHaveBeenCalledWith(3);
        });
    });

    it('displays start time, end time, and clean energy avg (req 2b)', async () => {
        const user = userEvent.setup();
        vi.spyOn(energyApi, 'fetchOptimalWindow').mockResolvedValue(mockWindow);
        render(<ChargingForm onSelectCharger={vi.fn()} />);

        await user.click(screen.getByRole('button', { name: /find best time/i }));

        await waitFor(() => expect(screen.getByText(/65.9%/)).toBeInTheDocument());
        expect(screen.getByText(/start:/i)).toBeInTheDocument();
        expect(screen.getByText(/end:/i)).toBeInTheDocument();
    });

    it('shows error message on fetch failure', async () => {
        const user = userEvent.setup();
        vi.spyOn(energyApi, 'fetchOptimalWindow').mockRejectedValue(new Error('Network error'));
        render(<ChargingForm onSelectCharger={vi.fn()} />);

        await user.click(screen.getByRole('button', { name: /find best time/i }));

        await waitFor(() => expect(screen.getByText(/failed to fetch/i)).toBeInTheDocument());
    });
});
