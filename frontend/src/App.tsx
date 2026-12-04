import { useEffect, useState } from 'react'
import { getReservations } from './api/reservation'
import { AuthForm } from './components/AuthForm'
import { ChangePasswordForm } from './components/ChangePasswordForm'
import { ChargerMap } from './components/ChargerMap'
import { ChargingForm } from './components/ChargingForm'
import { EnergyChart } from './components/EnergyChart'
import { MyReservations } from './components/MyReservations'
import { ReservationForm } from './components/ReservationForm'
import type { AuthResponse, User } from './types/auth'
import type { Reservation } from './types/reservation'

const THEME_KEY = 'theme'
const TOKEN_KEY = 'auth_token'
const USER_KEY = 'auth_user'

function loadStoredUser(): User | null {
  const raw = localStorage.getItem(USER_KEY)

  if (!raw) return null
  try {
    return JSON.parse(raw) as User
  } catch {
    return null
  }
}

function App() {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(TOKEN_KEY),
  )
  const [user, setUser] = useState<User | null>(loadStoredUser)
  const [page, setPage] = useState<'home' | 'reservations' | 'login' | 'password'>('home')
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [loadingReservations, setLoadingReservations] = useState(false)
  const [prefillBooking, setPrefillBooking] = useState<{
    chargerId: number
    startTime: string
    numHours: number
  } | null>(null)
  const [dark, setDark] = useState<boolean>(() => {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved === 'dark') return true
    if (saved === 'light') return false
    return window.matchMedia('(prefers-color-scheme: dark)').matches
  })

  useEffect(() => {
    const root = document.documentElement
    if (dark) {
      root.classList.add('dark')
      localStorage.setItem(THEME_KEY, 'dark')
    } else {
      root.classList.remove('dark')
      localStorage.setItem(THEME_KEY, 'light')
    }
  }, [dark])

  useEffect(() => {
    if (!token) {
      setReservations([])
      return
    }

    let active = true
    setLoadingReservations(true)
    getReservations(token)
      .then((data) => {
        if (active) setReservations(data)
      })
      .catch(() => {
        if (active) setReservations([])
      })
      .finally(() => {
        if (active) setLoadingReservations(false)
      })

    return () => {
      active = false
    }
  }, [token])

  const handleAuthSuccess = (data: AuthResponse) => {
    localStorage.setItem(TOKEN_KEY, data.token)
    localStorage.setItem(USER_KEY, JSON.stringify(data.user))
    setToken(data.token)
    setUser(data.user)
    if (page === 'login') {
      setPage('home')
    }
  }

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    setToken(null)
    setUser(null)
    setPage('home')
  }

  const handleReservationCreated = (created: Reservation) => {
    setReservations((prev) =>
      [...prev, created].sort(
        (a, b) =>
          new Date(a.startTime).getTime() - new Date(b.startTime).getTime(),
      ),
    )
  }

  const handleReservationCancelled = (id: number) => {
    setReservations((prev) => prev.filter((item) => item.id !== id))
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-6">
            <img src="/img_1.png"  width={50} height={50} alt="UK Energy Dashboard logo"/>
            <span className="app-logo">UK Energy Dashboard</span>

            <nav className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPage('home')}
                className={page === 'home' ? 'nav-tab-active' : 'nav-tab'}
              >
                Home
              </button>
              <button
                type="button"
                onClick={() => setPage('reservations')}
                className={
                  page === 'reservations' ? 'nav-tab-active' : 'nav-tab'
                }
              >
                Reservations
              </button>
            </nav>
          </div>

          <button
            type="button"
            onClick={() => setDark((prev) => !prev)}
            aria-label="Toggle dark mode"
            className="btn-outline mr-auto"
          >
            {dark ? 'Light Mode' : 'Dark Mode'}
          </button>

          {token && user ? (
            <div className="flex items-center gap-3">
              <span className="text-muted">{user.name || user.email}</span>
              <button
                type="button"
                onClick={() => setPage('password')}
                className={page === 'password' ? 'nav-tab-active' : 'btn-outline'}
              >
                Change password
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="btn-outline"
              >
                Log out
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setPage('login')}
              className="btn-primary"
            >
              Log in
            </button>
          )}
        </div>
      </header>

      <main className="mx-auto flex max-w-5xl justify-center px-4 py-12">
        {page === 'login' && !token ? (
          <AuthForm onSuccess={handleAuthSuccess} />
        ) : page === 'password' && token ? (
          <div className="card w-full max-w-md">
            <ChangePasswordForm
              token={token}
              onCancel={() => setPage('home')}
            />
          </div>
        ) : page === 'home' ? (
          <div className="w-full space-y-6">
            <div className="card">
              <EnergyChart />
            </div>

            <div className="card">
              <ChargingForm
                onSelectCharger={(data) => {
                  setPrefillBooking(data)
                  setPage('reservations')
                }}
              />
            </div>

            <div className="card">
              {token ? (
                <MyReservations
                  token={token}
                  reservations={reservations}
                  loading={loadingReservations}
                  onCancelled={handleReservationCancelled}
                />
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <p className="text-muted">
                    Log in to see and manage your reservations.
                  </p>
                  <button
                    type="button"
                    onClick={() => setPage('login')}
                    className="btn-primary"
                  >
                    Log in
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setPage('reservations')}
              className="btn-primary w-full py-2.5"
            >
              Book a charger
            </button>
          </div>
        ) : !token ? (
          <AuthForm onSuccess={handleAuthSuccess} />
        ) : (
          <div className="w-full space-y-6">
            <div className="card">
              <ReservationForm
                token={token}
                initialData={prefillBooking}
                onCreated={handleReservationCreated}
              />
            </div>

            <div className="card">
              <ChargerMap
                onBookCharger={(charger) => {
                  setPrefillBooking({
                    chargerId: charger.id,
                    startTime: new Date(
                      Date.now() + 60 * 60 * 1000,
                    ).toISOString(),
                    numHours: 1,
                  })
                }}
              />
            </div>

            <div className="card">
              <MyReservations
                token={token}
                reservations={reservations}
                loading={loadingReservations}
                onCancelled={handleReservationCancelled}
              />
            </div>
          </div>
        )}
      </main>
      <footer className="mt-auto border-t border-slate-200/80 bg-white/60 backdrop-blur-xs dark:border-emerald-900/70 dark:bg-emerald-950/60">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs sm:flex-row">
          <div className="flex items-center gap-2 text-slate-600 dark:text-emerald-200/80">
            <span className="font-medium text-slate-800 dark:text-emerald-100">
              UK Energy Dashboard
            </span>
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
            <span>Demo application - charger locations and bookings are simulated</span>
          </div>

          <p className="text-muted">
            Forecast data via{' '}
            <a
                href="https://carbon-intensity.github.io/api-definitions/?shell#get-generation-from-to"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-emerald-700 underline-offset-2 hover:underline dark:text-emerald-300"
            >
              National Energy System Operator API
            </a>
          </p>
        </div>
      </footer>
    </div>
  )
}

export default App
