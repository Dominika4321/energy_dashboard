export interface DaySummary {
    averages: Record<string, number>;
    cleanEnergyAvg: number;
}

export interface TimelinePoint {
    from: string;
    cleanPerc: number;
}

export interface GenerationData {
    summary: Record<string, DaySummary>;
    cleanEnergyPercentage: number;
    timeline: TimelinePoint[];
}

export interface GenerationResponse {
    success: boolean;
    data: GenerationData;
}

export interface OptimalWindowData {
    from: string;
    to: string;
    cleanEnergyAvg: number
}
export interface OptimalWindowResponse {
    success: boolean;
    data: OptimalWindowData
}