import { useCallback, useEffect, useState } from 'react';
import {
    Area,
    AreaChart,
    CartesianGrid,
    Cell,
    Legend,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { fetchEnergyMix } from '../api/energy';
import type { DaySummary, TimelinePoint } from '../types/energy.routes';

export const COLORS: Record<string, string> = {
    wind: 'var(--color-wind)',
    solar: 'var(--color-solar)',
    hydro: 'var(--color-hydro)',
    nuclear: 'var(--color-nuclear)',
    biomass: 'var(--color-biomass)',
    gas: 'var(--color-gas)',
    coal: 'var(--color-coal)',
    imports: 'var(--color-imports)',
    other: 'var(--color-other)',
};

function formatTimelineLabel(iso: string): string {
    const date = new Date(iso);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const mins = String(date.getMinutes()).padStart(2, '0');
    return `${day}.${month} ${hours}:${mins}`;
}

function formatDayLabel(isoDate: string): string {
    return new Date(`${isoDate}T00:00:00Z`).toLocaleDateString('en-GB', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        timeZone: 'UTC',
    });
}

export function EnergyChart() {
    const [summary, setSummary] = useState<Record<string, DaySummary>>({});
    const [timeline, setTimeline] = useState<TimelinePoint[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const loadEnergyMix = useCallback(() => {
        setLoading(true);
        setError(null);
        fetchEnergyMix()
            .then((response) => {
                if (response.success) {
                    setSummary(response.data.summary);
                    setTimeline(response.data.timeline ?? []);
                } else {
                    setError('Unable to load energy mix data.');
                }
            })
            .catch((err) => {
                setError(err instanceof Error ? err.message : 'Unable to load energy mix data.');
            })
            .finally(() => setLoading(false));
    }, []);

    useEffect(() => {
        loadEnergyMix();
    }, [loadEnergyMix]);

    if (loading) {
        return <div className="py-10 text-center text-sm text-muted">Loading data...</div>;
    }

    if (error) {
        return (
            <div className="alert-error flex flex-wrap items-center justify-between gap-3">
                <span>{error}</span>
                <button type="button" onClick={loadEnergyMix} className="btn-outline">
                    Retry
                </button>
            </div>
        );
    }

    const days = Object.entries(summary).slice(0, 3);
    const maxCleanAvg =
        days.length > 0 ? Math.max(...days.map(([, day]) => day.cleanEnergyAvg)) : 0;

    const trendData = timeline.map((point) => ({
        time: formatTimelineLabel(point.from),
        cleanPerc: point.cleanPerc,
    }));

    return (
        <div className="space-y-8">
            <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-3">
                {days.map(([date, day], index) => {
                    const slices = Object.entries(day.averages)
                        .filter(([, value]) => value > 0)
                        .map(([name, value]) => ({ name, value }));
                    const isGreenest = days.length > 1 && day.cleanEnergyAvg === maxCleanAvg;

                    return (
                        <div key={date} className="min-w-0 h-[340px]">
                            <h3 className="text-center font-semibold">{formatDayLabel(date)}</h3>
                            <div className="mt-1 flex items-center justify-center gap-2 text-xs">
                                <span className="text-muted">
                                    Clean energy: <strong>{day.cleanEnergyAvg}%</strong>
                                </span>
                                {isGreenest && <span className="badge-green">Greenest day</span>}
                            </div>
                            <ResponsiveContainer width="100%" height={280}>
                                <PieChart margin={{ top: 0, right: 30, bottom: 0, left: 30 }}>
                                    <Pie
                                        data={slices}
                                        cx="50%"
                                        cy={100}
                                        outerRadius={90}
                                        dataKey="value"
                                        label={false}
                                    >
                                        {slices.map((entry) => (
                                            <Cell
                                                key={`cell-${entry.name}`}
                                                fill={COLORS[entry.name] ?? '#ccc'}
                                            />
                                        ))}
                                    </Pie>
                                    <Tooltip
                                        formatter={(value) => `${value}%`}
                                        contentStyle={{
                                            backgroundColor: 'var(--tooltip-bg)',
                                            borderColor: 'var(--tooltip-border)',
                                            borderRadius: '0.5rem',
                                            color: 'var(--tooltip-text)',
                                        }}
                                        itemStyle={{ color: 'var(--tooltip-text)' }}
                                        labelStyle={{ color: 'var(--tooltip-item)', fontWeight: 600 }}
                                    />
                                    {index === 0 && (
                                        <Legend
                                            verticalAlign="bottom"
                                            align="left"
                                            iconType="square"
                                        />
                                    )}
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    );
                })}
            </div>

            {trendData.length > 0 && (
                <div className="border-t border-slate-200 pt-6 dark:border-emerald-800">
                    <h3 className="heading-md mb-4">Clean Energy Forecast (30-min intervals)</h3>
                    <ResponsiveContainer width="100%" height={220}>
                        <AreaChart
                            data={trendData}
                            margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
                        >
                            <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                            <XAxis dataKey="time" tick={{ fontSize: 11 }} minTickGap={32} />
                            <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                            <Tooltip
                                formatter={(value) => [`${value}%`, 'Clean energy']}
                                contentStyle={{
                                    backgroundColor: 'var(--tooltip-bg)',
                                    borderColor: 'var(--tooltip-border)',
                                    borderRadius: '0.5rem',
                                    color: 'var(--tooltip-text)',
                                }}
                                itemStyle={{ color: 'var(--tooltip-item)' }}
                                labelStyle={{ color: 'var(--tooltip-text)', fontWeight: 600, marginBottom: '4px' }}
                            />
                            <Area
                                type="monotone"
                                dataKey="cleanPerc"
                                stroke="var(--area-stroke)"
                                strokeWidth={2}
                                fill="var(--area-fill)"
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            )}
        </div>
    );
}