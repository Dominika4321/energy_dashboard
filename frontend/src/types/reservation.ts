export interface Charger {
  id: number
  name: string
  location: string
  lat: number
  lon: number
}

export interface Reservation {
  id: number
  startTime: string
  endTime: string
  userId: number
  chargerId: number
  chargerName: string
  chargerLocation: string
}

export interface CreateReservationPayload {
  chargerId: number
  startTime: string
  durationHours: number
}
