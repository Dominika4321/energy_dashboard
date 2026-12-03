import type { GenerationResponse, OptimalWindowResponse } from '../types/energy.routes'

export async function fetchEnergyMix(): Promise<GenerationResponse> {
    const response = await fetch(`/api/generation`, {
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
    const response = await fetch(`/api/optimaltime?hours=${hours}`, {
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