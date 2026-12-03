interface FuelItem {
    fuel: string;
    perc: number;
}

interface ApiInterval {
    from: string;
    to: string;
    generationmix: FuelItem[];
}

interface GenerationResponse {
    data: ApiInterval[];
}

export interface DaySummary {
    averages: Record<string, number>;
    cleanEnergyAvg: number;
}

const CLEAN_ENERGY = new Set(['biomass', 'nuclear', 'hydro', 'wind', 'solar']);
const API_BASE_URL = 'https://api.carbonintensity.org.uk/generation';

async function fetchGenerationIntervals(from: Date, to: Date): Promise<ApiInterval[]> {
    const response = await fetch(`${API_BASE_URL}/${from.toISOString()}/${to.toISOString()}`);
    if (!response.ok) {
        throw Object.assign(new Error('Unable to fetch data.'), { status: 502 });
    }
    const json = (await response.json()) as GenerationResponse;
    return json.data ?? [];
}

export async function getGenerationSummary() {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    const dateFrom = new Date(now);
    dateFrom.setUTCHours(0, 0, 0, 0);
    const dateTo = new Date(now);
    dateTo.setUTCHours(23, 30, 0, 0);
    dateTo.setUTCDate(dateTo.getUTCDate() + 2);

    const intervals = await fetchGenerationIntervals(dateFrom, dateTo);
    const groupedData: Record<string, Record<string, number[]>> = {};
    const timeline: { from: string; cleanPerc: number }[] = [];

    for (const interval of intervals) {
        const [date] = interval.from.split('T');
        if (!date || !todayStr) continue;

        const diffDays = Math.floor(
            (new Date(date).getTime() - new Date(todayStr).getTime()) / (1000 * 60 * 60 * 24)
        );
        if (diffDays < 0 || diffDays > 2) continue;

        if (!groupedData[date]) {
            groupedData[date] = {};
        }
        const dataForDay = groupedData[date];

        let intervalCleanPerc = 0;
        for (const item of interval.generationmix) {
            if (!dataForDay[item.fuel]) {
                dataForDay[item.fuel] = [];
            }
            dataForDay[item.fuel]?.push(item.perc);
            if (CLEAN_ENERGY.has(item.fuel)) {
                intervalCleanPerc += item.perc;
            }
        }

        timeline.push({
            from: interval.from,
            cleanPerc: Math.round(intervalCleanPerc * 10) / 10,
        });
    }

    const summary: Record<string, DaySummary> = {};
    let totalEnergy = 0;
    let totalCleanEnergy = 0;

    for (const [date, fuels] of Object.entries(groupedData)) {
        const averages: Record<string, number> = {};
        let cleanEnergyAvg = 0;

        for (const [fuel, percs] of Object.entries(fuels)) {
            if (percs.length === 0) continue;
            const sum = percs.reduce((acc, p) => acc + p, 0);
            const avg = sum / percs.length;
            averages[fuel] = Math.round(avg * 10) / 10;
            totalEnergy += sum;

            if (CLEAN_ENERGY.has(fuel)) {
                totalCleanEnergy += sum;
                cleanEnergyAvg += avg;
            }
        }

        summary[date] = {
            averages,
            cleanEnergyAvg: Math.round(cleanEnergyAvg * 10) / 10,
        };
    }

    const cleanEnergyPercentage =
        totalEnergy > 0 ? Math.round((totalCleanEnergy / totalEnergy) * 1000) / 10 : 0;

    return { summary, cleanEnergyPercentage, timeline };
}

export async function getOptimalChargingWindow(hours: number) {
    const now = new Date();
    const dateFrom = new Date(now);
    dateFrom.setUTCHours(0, 0, 0, 0);
    dateFrom.setUTCDate(dateFrom.getUTCDate() + 1);

    const dateTo = new Date(now);
    dateTo.setUTCHours(23, 30, 0, 0);
    dateTo.setUTCDate(dateTo.getUTCDate() + 2);

    const intervals = await fetchGenerationIntervals(dateFrom, dateTo);
    const flat = intervals.map((interval) => {
        const cleanPerc = interval.generationmix
            .filter((item) => CLEAN_ENERGY.has(item.fuel))
            .reduce((sum, item) => sum + item.perc, 0);

        return { from: interval.from, to: interval.to, cleanPerc };
    });

    const windowSize = hours * 2;
    if (flat.length < windowSize) {
        throw Object.assign(new Error('Not enough forecast data for the requested window.'), {
            status: 502,
        });
    }

    let bestStart = 0;
    let currentSum = flat.slice(0, windowSize).reduce((sum, item) => sum + item.cleanPerc, 0);
    let bestSum = currentSum;

    for (let i = 1; i <= flat.length - windowSize; i++) {
        const nextItem = flat[i + windowSize - 1];
        const prevItem = flat[i - 1];
        if (!nextItem || !prevItem) continue;

        currentSum += nextItem.cleanPerc - prevItem.cleanPerc;
        if (currentSum > bestSum) {
            bestSum = currentSum;
            bestStart = i;
        }
    }

    const first = flat[bestStart];
    const last = flat[bestStart + windowSize - 1];
    if (!first || !last) {
        throw Object.assign(new Error('Unable to determine optimal window.'), { status: 500 });
    }

    return {
        from: first.from,
        to: last.to,
        cleanEnergyAvg: Math.round((bestSum / windowSize) * 10) / 10,
    };
}