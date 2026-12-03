import { afterEach, describe, expect, it, vi } from 'vitest';
import {
    getGenerationSummary,
    getOptimalChargingWindow,
} from '../services/energyData.service';

function makeInterval(from: string, to: string, wind: number, gas: number) {
    return {
        from,
        to,
        generationmix: [
            { fuel: 'wind', perc: wind },
            { fuel: 'solar', perc: 10 },
            { fuel: 'gas', perc: gas },
        ],
    };
}

describe('energyData.service', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('calculates daily averages and clean energy percentage', async () => {
        const today = new Date().toISOString().split('T')[0]!;
        const mockData = {
            data: [
                makeInterval(`${today}T00:00Z`, `${today}T00:30Z`, 40, 50),
                makeInterval(`${today}T00:30Z`, `${today}T01:00Z`, 60, 30),
            ],
        };

        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue({
                ok: true,
                json: async () => mockData,
            })
        );

        const result = await getGenerationSummary();

        expect(result.summary[today]).toEqual({
            averages: { wind: 50, solar: 10, gas: 40 },
            cleanEnergyAvg: 60,
        });
        expect(result.cleanEnergyPercentage).toBe(60);
    });

    it('finds the cleanest charging window using sliding window', async () => {
        const mockData = {
            data: [
                makeInterval('2026-12-04T00:00Z', '2026-12-04T00:30Z', 10, 80),
                makeInterval('2026-12-04T00:30Z', '2026-12-04T01:00Z', 70, 20),
                makeInterval('2026-12-04T01:00Z', '2026-12-04T01:30Z', 80, 10),
                makeInterval('2026-12-04T01:30Z', '2026-12-04T02:00Z', 20, 70),
            ],
        };

        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue({
                ok: true,
                json: async () => mockData,
            })
        );

        const result = await getOptimalChargingWindow(1);

        expect(result).toEqual({
            from: '2026-12-04T00:30Z',
            to: '2026-12-04T01:30Z',
            cleanEnergyAvg: 85,
        });
    });

    it('throws when forecast data is insufficient for requested hours', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue({
                ok: true,
                json: async () => ({
                    data: [makeInterval('2026-12-04T00:00Z', '2026-12-04T00:30Z', 50, 40)],
                }),
            })
        );

        await expect(getOptimalChargingWindow(2)).rejects.toThrow(
            'Not enough forecast data for the requested window.'
        );
    });
});
