export type InventoryPhase = "morning" | "night";

export interface InventoryItemSnapshot {
  sku: string;
  name: string;
  location: string;
  category: string;
  quantity: number;
  threshold: number;
  target: number;
  variance: number;
  trend: "up" | "down" | "flat";
  change: number;
  inbound: number;
  outbound: number;
  status: "healthy" | "watch" | "critical";
  notes?: string;
}

export interface InventorySummary {
  totalUnits: number;
  lowStockCount: number;
  averageFillRate: number;
  lastUpdated: string;
  cycleLabel: string;
  nextWindow: string;
}

export interface InventorySnapshot {
  phase: InventoryPhase;
  timestamp: string;
  summary: InventorySummary;
  items: InventoryItemSnapshot[];
  alerts: string[];
}
