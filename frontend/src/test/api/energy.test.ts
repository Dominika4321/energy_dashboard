import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fetchEnergyMix, getEnergyMix, fetchOptimalWindow } from '../../api/energy';

const mockGenerationResponse = {
    success: true,
    data: {
        cleanEnergyPercentage: 51.1,
        summary: {
            '2026-06-14': { averages: { wind: 20, gas: 50, solar: 10, imports: 20 }, cleanEnergyAvg: 48.1 },
            '2026-06-15': { averages: { wind: 18, gas: 52, solar: 12, imports: 18 }, cleanEnergyAvg: 48.0 },
            '2026-06-16': { averages: { wind: 22, gas: 48, solar: 11, imports: 19 }, cleanEnergyAvg: 50.6 },
        },
    },
};

const mockOptimalWindowResponse = {
    success: true,
    data: {
        from: '2026-06-17T13:00:00Z',
        to: '2026-06-17T14:00:00Z',
        cleanEnergyAvg: 65.9,
    },
};

describe('energy API test', () => {
    const fetchMock = vi.fn();

    beforeEach(() => {
        vi.stubGlobal('fetch', fetchMock);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.clearAllMocks();
    });

    describe('fetchEnergyMix / getEnergyMix', () => {
        it('calls GET /api/generation and returns parsed data', async () => {
            fetchMock.mockResolvedValue({
                ok: true,
                json: vi.fn().mockResolvedValue(mockGenerationResponse),
            });

            const result = await fetchEnergyMix();

            expect(fetchMock).toHaveBeenCalledWith('/api/generation', {
                method: 'GET',
                headers: { 'Content-Type': 'application/json' },
            });
            expect(result).toEqual(mockGenerationResponse);
        });

        it('getEnergyMix delegates to fetchEnergyMix', async () => {
            fetchMock.mockResolvedValue({
                ok: true,
                json: vi.fn().mockResolvedValue(mockGenerationResponse),
            });

            const result = await getEnergyMix();

            expect(fetchMock).toHaveBeenCalledTimes(1);
            expect(result).toEqual(mockGenerationResponse);
        });

        it('throws error with backend message when response is not ok', async () => {
            fetchMock.mockResolvedValue({
                ok: false,
                json: vi.fn().mockResolvedValue({ message: 'Generation service unavailable' }),
            });

            await expect(fetchEnergyMix()).rejects.toThrow('Generation service unavailable');
        });

        it('throws fallback error when response is not ok and JSON parsing fails', async () => {
            fetchMock.mockResolvedValue({
                ok: false,
                json: vi.fn().mockRejectedValue(new Error('Invalid JSON')),
            });

            await expect(fetchEnergyMix()).rejects.toThrow('Data fetch failed');
        });
    });

    describe('fetchOptimalWindow', () => {
        it('calls GET /api/optimaltime with hours query param and returns data', async () => {
            fetchMock.mockResolvedValue({
                ok: true,
                json: vi.fn().mockResolvedValue(mockOptimalWindowResponse),
            });

            const result = await fetchOptimalWindow(3);

            expect(fetchMock).toHaveBeenCalledWith('/api/optimaltime?hours=3', {
                method: 'GET',
                headers: { 'Content-Type': 'application/json' },
            });
            expect(result).toEqual(mockOptimalWindowResponse);
        });

        it('throws error from "error" field when response is not ok', async () => {
            fetchMock.mockResolvedValue({
                ok: false,
                json: vi.fn().mockResolvedValue({ error: 'Invalid hours parameter' }),
            });

            await expect(fetchOptimalWindow(10)).rejects.toThrow('Invalid hours parameter');
        });

        it('throws fallback error when response is not ok and body is empty', async () => {
            fetchMock.mockResolvedValue({
                ok: false,
                json: vi.fn().mockResolvedValue(null),
            });

            await expect(fetchOptimalWindow(2)).rejects.toThrow('Data fetch failed');
        });
    });
});