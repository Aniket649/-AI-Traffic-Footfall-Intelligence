export interface Detection {
  bbox: [number, number, number, number];
  class: string;
  score: number;
}

export interface ZoneData {
  id: string;
  name: string;
  count: number;
  density: 'Low' | 'Medium' | 'High';
  riskScore: number;
}

export interface HistoricalData {
  timestamp: string;
  count: number;
  riskScore: number;
}

export interface Recommendation {
  id: string;
  type: 'operational' | 'safety' | 'info';
  message: string;
  priority: 'low' | 'medium' | 'high';
}
