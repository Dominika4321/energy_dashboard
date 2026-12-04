import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as reservationApi from '../api/reservation'
import { MyReservations } from '../components/MyReservations'
import type { Reservation } from '../types/reservation'

vi.mock('../api/reservation', () => ({
  getChargers: vi.fn(),
  getChargersForTimeinput: vi.fn(),
  getReservations: vi.fn(),
  createReservation: vi.fn(),
  deleteReservation: vi.fn(),
}))

const sampleReservations: Reservation[] = [
  {
    id: 1,
    startTime: '2099-12-04T10:00:00Z',
    endTime: '2099-12-04T12:00:00Z',
    userId: 1,
    chargerId: 1,
    chargerName: 'Charger A1',
    chargerLocation: 'London, Soho Square 12',
  },
]

describe('MyReservations', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  it('renders empty state when user has no reservations', () => {
    render(
      <MyReservations
        token="jwt-token"
        reservations={[]}
        loading={false}
        onCancelled={vi.fn()}
      />,
    )

    expect(
      screen.getByText('You have no reservations yet.'),
    ).toBeInTheDocument()
  })

  it('switches between list and calendar views', async () => {
    const user = userEvent.setup()
    render(
      <MyReservations
        token="jwt-token"
        reservations={sampleReservations}
        loading={false}
        onCancelled={vi.fn()}
      />,
    )

    expect(screen.getByText('Charger A1')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Calendar' }))
    expect(screen.getByText('2099-12-04')).toBeInTheDocument()
  })

  it('cancels reservation and calls onCancelled', async () => {
    const user = userEvent.setup()
    const onCancelled = vi.fn()
    vi.mocked(reservationApi.deleteReservation).mockResolvedValue(
      sampleReservations[0]!,
    )

    render(
      <MyReservations
        token="jwt-token"
        reservations={sampleReservations}
        loading={false}
        onCancelled={onCancelled}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    await waitFor(() => {
      expect(reservationApi.deleteReservation).toHaveBeenCalledWith(1)
      expect(onCancelled).toHaveBeenCalledWith(1)
    })
  })
})
