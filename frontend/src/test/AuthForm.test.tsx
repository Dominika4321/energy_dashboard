import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as authApi from '../api/auth'
import { AuthForm } from '../components/AuthForm'

vi.mock('../api/auth', () => ({
  login: vi.fn(),
  register: vi.fn(),
}))

describe('AuthForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  it('toggles between login and register modes', async () => {
    const user = userEvent.setup()
    render(<AuthForm onSuccess={vi.fn()} />)

    expect(screen.queryByLabelText(/name/i)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Register' }))
    expect(screen.getByLabelText(/name/i)).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Create account' }),
    ).toBeInTheDocument()
  })

  it('submits login credentials and calls onSuccess', async () => {
    const user = userEvent.setup()
    const onSuccess = vi.fn()
    vi.mocked(authApi.login).mockResolvedValue({
      token: 'jwt-token',
      user: {
        id: 1,
        email: 'john@example.com',
        name: 'John',
        createdAt: '2026-12-03T10:00:00Z',
      },
    })

    render(<AuthForm onSuccess={onSuccess} />)

    await user.type(screen.getByLabelText(/email/i), 'john@example.com')
    await user.type(screen.getByLabelText(/password/i), 'password123')
    await user.click(screen.getAllByRole('button', { name: 'Log in' })[1]!)

    await waitFor(() => {
      expect(authApi.login).toHaveBeenCalledWith(
        'john@example.com',
        'password123',
      )
      expect(onSuccess).toHaveBeenCalledTimes(1)
    })
  })

  it('displays error message when authentication fails', async () => {
    const user = userEvent.setup()
    vi.mocked(authApi.login).mockRejectedValue(
      new Error('Incorrect email or password'),
    )

    render(<AuthForm onSuccess={vi.fn()} />)

    await user.type(screen.getByLabelText(/email/i), 'john@example.com')
    await user.type(screen.getByLabelText(/password/i), 'wrong')
    await user.click(screen.getAllByRole('button', { name: 'Log in' })[1]!)

    expect(
      await screen.findByText('Incorrect email or password'),
    ).toBeInTheDocument()
  })
})
