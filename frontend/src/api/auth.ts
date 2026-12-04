import type { AuthResponse } from '../types/auth'
import { API_URL } from './config'

async function postAuth(
    endpoint: 'login' | 'register',
    payload: Record<string, string | undefined>,
): Promise<AuthResponse> {
  const response = await fetch(`${API_URL}/auth/${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(data?.error || 'Authentication failed')
  }

  return data as AuthResponse
}

export function login(email: string, password: string): Promise<AuthResponse> {
  return postAuth('login', { email, password })
}

export function register(
    email: string,
    password: string,
    name?: string,
): Promise<AuthResponse> {
  return postAuth('register', {
    email,
    password,
    name: name?.trim() || undefined,
  })
}

export async function changePassword(
    token: string,
    currentPassword: string,
    newPassword: string,
): Promise<{ message: string }> {
  const response = await fetch(`${API_URL}/auth/change-password`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ currentPassword, newPassword }),
  })

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(data?.error || 'Failed to change password')
  }

  return data as { message: string }
}