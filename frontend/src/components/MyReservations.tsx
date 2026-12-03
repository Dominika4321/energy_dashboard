import { useState } from 'react'
import { deleteReservation } from '../api/reservation'
import type { Reservation } from '../types/reservation'

interface MyReservationsProps {
  token: string
  reservations: Reservation[]
  loading: boolean
  onCancelled: (id: number) => void

}

function formatTimeRange(startIso: string, endIso: string): string {
  const start = new Date(startIso)
  const end = new Date(endIso)
  const timeOpts: Intl.DateTimeFormatOptions = {
    hour: '2-digit',
    minute: '2-digit',
  }
  return `${start.toLocaleTimeString([], timeOpts)} - ${end.toLocaleTimeString([], timeOpts)}`
}

function groupByDate(reservations: Reservation[]): Record<string, Reservation[]> {
  const grouped: Record<string, Reservation[]> = {}
  for (const res of reservations) {
    const dayKey = new Date(res.startTime).toISOString().split('T')[0] ?? ''
    if (!grouped[dayKey]) {
      grouped[dayKey] = []
    }
    grouped[dayKey].push(res)
  }
  return grouped
}

export function MyReservations({
                                 reservations,
                                 loading,
                                 onCancelled,
                               }: MyReservationsProps) {
  const [cancellingId, setCancellingId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [view, setView] = useState<'list' | 'calendar'>('list')
  const now = new Date()
  const upcomingReservations = reservations.filter(
      (res) => new Date(res.endTime) >= now
  )
  const handleCancel = async (id: number) => {
    setError(null)
    setCancellingId(id)

    try {
      await deleteReservation(id)
      onCancelled(id)
    } catch (err) {
      setError(
          err instanceof Error ? err.message : 'Failed to cancel reservation',
      )
    } finally {
      setCancellingId(null)
    }
  }

  const groupedReservations = groupByDate(upcomingReservations)

  return (
      <div>
        <div>

          <div className="flex items-center justify-between">
            <h2 className="heading-md">
              My Reservations ({upcomingReservations.length})
            </h2>
            <div className="grid grid-cols-2 rounded-lg bg-slate-100 p-1 dark:bg-emerald-950">
              <button
                  type="button"
                  onClick={() => setView('list')}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                      view === 'list'
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-emerald-800 dark:text-emerald-100'
                          : 'text-slate-600 hover:text-slate-900 dark:text-emerald-200 dark:hover:text-white'
                  }`}
              >
                List
              </button>
              <button
                  type="button"
                  onClick={() => setView('calendar')}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                      view === 'calendar'
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-emerald-800 dark:text-emerald-100'
                          : 'text-slate-600 hover:text-slate-900 dark:text-emerald-200 dark:hover:text-white'
                  }`}
              >
                Calendar
              </button>
            </div>
          </div>

          {error && (
              <div className="alert-error mt-4">
                {error}
              </div>
          )}

          {loading ? (
              <p className="text-muted mt-4">Loading reservations...</p>
          ) : upcomingReservations.length === 0 ? (
              <p className="text-muted mt-4">
                You have no reservations yet.
              </p>
          ) : view === 'list' ? (
              <ul className="mt-4 space-y-3">
                {upcomingReservations.map((res) => (
                    <li
                        key={res.id}
                        className="card-subtle flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-slate-900 dark:text-emerald-50">
                          {res.chargerName}
                          <span className="text-muted ml-2 font-normal">
                    {res.chargerLocation}
                  </span>
                        </p>
                        <p className="text-muted mt-0.5 text-xs">
                          {new Date(res.startTime).toLocaleDateString()} ·{' '}
                          {formatTimeRange(res.startTime, res.endTime)}
                        </p>
                      </div>
                      <button
                          type="button"
                          onClick={() => handleCancel(res.id)}
                          disabled={cancellingId === res.id}
                          className="btn-danger disabled:opacity-50"
                      >
                        {cancellingId === res.id ? 'Cancelling...' : 'Cancel'}
                      </button>
                    </li>
                ))}
              </ul>
          ) : (
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Object.entries(groupedReservations).map(([day, items]) => (
                    <div
                        key={day}
                        className="card-subtle"
                    >
                      <p className="text-sm font-semibold text-slate-800 dark:text-emerald-100">{day}</p>
                      <div className="mt-3 space-y-2">
                        {items.map((item) => (
                            <div
                                key={item.id}
                                className="rounded-lg border border-emerald-200 bg-white p-2.5 text-xs dark:border-emerald-700 dark:bg-emerald-900"
                            >
                              <p className="font-medium text-emerald-700 dark:text-emerald-300">
                                {formatTimeRange(item.startTime, item.endTime)}
                              </p>
                              <p className="mt-0.5 text-slate-800 dark:text-emerald-50">{item.chargerName}</p>
                              <p className="text-muted text-xs">{item.chargerLocation}</p>
                            </div>
                        ))}
                      </div>
                    </div>
                ))}
              </div>
          )}
        </div>
      </div>
  )
}