export interface User {
  id: number
  email: string
  name: string | null
  createdAt: string
}

export interface AuthResponse {
  token: string
  user: User
}
