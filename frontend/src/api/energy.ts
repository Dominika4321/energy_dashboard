import type { GenerationResponse, OptimalWindowResponse } from '../types/energy.routes'
import { API_URL } from './config'

export async function fetchEnergyMix(): Promise<GenerationResponse> {
    const response = await fetch(`${API_URL}/generation`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
    })

    const data = await response.json().catch(() => null)

    if (!response.ok) {
        throw new Error(data?.message || data?.error || 'Data fetch failed')
    }

    return data as GenerationResponse
}

export async function getEnergyMix(): Promise<GenerationResponse> {
    return fetchEnergyMix()
}

async function getOptimalChargingWindow(
    hours: number,
): Promise<OptimalWindowResponse> {
    const response = await fetch(`${API_URL}/optimaltime?hours=${hours}`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
    })

    const data = await response.json().catch(() => null)

    if (!response.ok) {
        throw new Error(data?.message || data?.error || 'Data fetch failed')
    }

    return data as OptimalWindowResponse
}

export async function fetchOptimalWindow(
    hours: number,
): Promise<OptimalWindowResponse> {
    return getOptimalChargingWindow(hours)
}