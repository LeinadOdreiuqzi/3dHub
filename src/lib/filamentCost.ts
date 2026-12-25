/**
 * Filament & 3D print cost calculator.
 * Core filament formula adapted from Printventory filament-cost.js (MIT License, Copyright (c) 2026 Printventory).
 */

export interface PrintCostInput {
  grams: number;
  pricePerKg: number;
  printHours: number;
  printerWatts: number;
  kwhPrice: number;
  extraHardwareCost?: number;
  failureRatePct?: number;
  markupPct?: number;
}

export interface PrintCostBreakdown {
  materialCost: number;
  electricityCost: number;
  hardwareCost: number;
  failureBufferCost: number;
  baseCost: number;
  suggestedPrice: number;
  profit: number;
}

export function costForFilamentGrams(grams: number, pricePerKg: number): number {
  const g = Number(grams);
  const p = Number(pricePerKg);
  if (!Number.isFinite(g) || g <= 0) return 0;
  if (!Number.isFinite(p) || p < 0) return 0;
  return (g / 1000) * p;
}

export function calculatePrintCost(input: PrintCostInput): PrintCostBreakdown {
  const materialCost = costForFilamentGrams(input.grams, input.pricePerKg);
  const hours = Math.max(0, Number(input.printHours) || 0);
  const watts = Math.max(0, Number(input.printerWatts) || 0);
  const kwhPrice = Math.max(0, Number(input.kwhPrice) || 0);
  const hardwareCost = Math.max(0, Number(input.extraHardwareCost) || 0);
  const failureRatePct = Math.max(0, Math.min(100, Number(input.failureRatePct) || 0));
  const markupPct = Math.max(0, Number(input.markupPct) || 0);

  const electricityCost = (watts / 1000) * hours * kwhPrice;
  const subtotal = materialCost + electricityCost + hardwareCost;
  const failureBufferCost = subtotal * (failureRatePct / 100);
  const baseCost = subtotal + failureBufferCost;
  const suggestedPrice = baseCost * (1 + markupPct / 100);
  const profit = suggestedPrice - baseCost;

  return {
    materialCost,
    electricityCost,
    hardwareCost,
    failureBufferCost,
    baseCost,
    suggestedPrice,
    profit,
  };
}
