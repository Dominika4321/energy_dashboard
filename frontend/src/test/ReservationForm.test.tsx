import '@testing-library/jest-dom/vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ReservationForm } from '../components/ReservationForm';
import * as reservationApi from '../api/reservation';

const mockChargers = [
    { id: 1, name: 'GreenPoint 1', location: 'Katowice' },
    { id: 2, name: 'EcoCharge 2', location: 'Gliwice' },
];

const mockCreatedReservation = {
    id: 99,
    chargerId: 1,
    chargerName: 'GreenPoint 1',
    chargerLocation: 'Katowice',
    startTime: '2026-06-17T12:00:00.000Z',
    endTime: '2026-06-17T15:00:00.000Z',
};

function futureLocalDateTime(): string {
    const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16);
}

describe('ReservationForm', () => {
    beforeEach(() => {
        vi.restoreAllMocks();
        vi.spyOn(reservationApi, 'getChargers').mockResolvedValue(mockChargers as any);
    });

    it('shows validation error when submitting without selecting a charger', async () => {
        const user = userEvent.setup();
        render(<ReservationForm token="token" onCreated={vi.fn()} />);

        await user.type(screen.getByLabelText(/start time/i), futureLocalDateTime());
        await user.click(screen.getByRole('button', { name: /create reservation/i }));

        expect(await screen.findByText('Please select a charger')).toBeInTheDocument();
    });

    it('allows selecting a charger from dropdown and submitting reservation', async () => {
        const user = userEvent.setup();
        const onCreated = vi.fn();
        const createSpy = vi
            .spyOn(reservationApi, 'createReservation')
            .mockResolvedValue(mockCreatedReservation as any);

        render(<ReservationForm token="token" onCreated={onCreated} />);

        await user.click(screen.getByRole('button', { name: /available chargers/i }));
        await waitFor(() => expect(screen.getByText('GreenPoint 1')).toBeInTheDocument());
        await user.click(screen.getByText('GreenPoint 1'));

        expect(screen.getByRole('button', { name: 'GreenPoint 1' })).toBeInTheDocument();

        const startLocal = futureLocalDateTime();
        await user.type(screen.getByLabelText(/start time/i), startLocal);
        await user.selectOptions(screen.getByLabelText(/duration/i), '3');

        await user.click(screen.getByRole('button', { name: /create reservation/i }));

        await waitFor(() => {
            expect(createSpy).toHaveBeenCalledWith({
                chargerId: 1,
                startTime: new Date(startLocal).toISOString(),
                durationHours: 3,
            });
        });
        expect(onCreated).toHaveBeenCalledWith(mockCreatedReservation);
        expect(await screen.findByText('Reservation created successfully.')).toBeInTheDocument();
    });

    it('pre-fills form fields when initialData is passed', async () => {
        render(
            <ReservationForm
                token="token"
                initialData={{
                    chargerId: 2,
                    startTime: '2026-06-17T14:00:00Z',
                    numHours: 4,
                }}
                onCreated={vi.fn()}
            />
        );

        await waitFor(() => {
            expect(screen.getByRole('button', { name: 'EcoCharge 2' })).toBeInTheDocument();
        });

        expect(screen.getByLabelText(/duration/i)).toHaveValue('4');
        expect((screen.getByLabelText(/start time/i) as HTMLInputElement).value).not.toBe('');
    });
});