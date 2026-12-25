import { useState } from 'react';
import { Calculator } from 'lucide-react';
import { calculatePrintCost } from '../../lib/filamentCost';
import { formatCurrency } from '../../lib/format';
import type { FilamentSpool, PrinterProfile } from '../../types/models';

interface CostCalculatorProps {
  filaments: FilamentSpool[];
  printers: PrinterProfile[];
}

export function CostCalculator({ filaments, printers }: CostCalculatorProps) {
  const defaultPrinter = printers.find((p) => p.isDefault) ?? printers[0];
  const defaultSpool = filaments[0];

  const [selectedSpoolId, setSelectedSpoolId] = useState(defaultSpool?.id ?? '');
  const [selectedPrinterId, setSelectedPrinterId] = useState(defaultPrinter?.id ?? '');
  const [grams, setGrams] = useState(65);
  const [pricePerKg, setPricePerKg] = useState(defaultSpool?.pricePerKg ?? 20);
  const [printHours, setPrintHours] = useState(3.5);
  const [printerWatts, setPrinterWatts] = useState(defaultPrinter?.wattsAvg ?? 120);
  const [kwhPrice, setKwhPrice] = useState(0.18);
  const [extraHardwareCost, setExtraHardwareCost] = useState(0);
  const [failureRatePct, setFailureRatePct] = useState(10);
  const [markupPct, setMarkupPct] = useState(40);
  const [currency, setCurrency] = useState('$');

  const handleSelectSpool = (id: string) => {
    setSelectedSpoolId(id);
    const spool = filaments.find((f) => f.id === id);
    if (spool) setPricePerKg(spool.pricePerKg);
  };

  const handleSelectPrinter = (id: string) => {
    setSelectedPrinterId(id);
    const printer = printers.find((p) => p.id === id);
    if (printer) setPrinterWatts(printer.wattsAvg);
  };

  const result = calculatePrintCost({
    grams,
    pricePerKg,
    printHours,
    printerWatts,
    kwhPrice,
    extraHardwareCost,
    failureRatePct,
    markupPct,
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="card-surface p-5 lg:col-span-7 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Calculator className="h-4 w-4 text-brand-500" />
            <h3 className="text-base font-bold text-ink-900 dark:text-ink-50">
              Calculadora rápida de costos
            </h3>
          </div>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="input-field w-20 py-1 text-xs"
            aria-label="Moneda"
          >
            <option value="$">$ USD</option>
            <option value="€">€ EUR</option>
            <option value="ARS $">ARS $</option>
            <option value="MXN $">MXN $</option>
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-ink-500 dark:text-ink-300 mb-1">
              Usar bobina del inventario
            </label>
            <select
              value={selectedSpoolId}
              onChange={(e) => handleSelectSpool(e.target.value)}
              className="input-field text-xs"
            >
              <option value="">Personalizado</option>
              {filaments.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({currency}{f.pricePerKg}/kg)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-500 dark:text-ink-300 mb-1">
              Usar impresora del taller
            </label>
            <select
              value={selectedPrinterId}
              onChange={(e) => handleSelectPrinter(e.target.value)}
              className="input-field text-xs"
            >
              <option value="">Personalizada</option>
              {printers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.wattsAvg}W)
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-ink-500 dark:text-ink-300 mb-1">
              Filamento (gramos)
            </label>
            <input
              type="number"
              min={0}
              step="1"
              value={grams}
              onChange={(e) => setGrams(Number(e.target.value))}
              className="input-field text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-500 dark:text-ink-300 mb-1">
              Precio / kg ({currency})
            </label>
            <input
              type="number"
              min={0}
              step="0.5"
              value={pricePerKg}
              onChange={(e) => setPricePerKg(Number(e.target.value))}
              className="input-field text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-500 dark:text-ink-300 mb-1">
              Tiempo (horas)
            </label>
            <input
              type="number"
              min={0}
              step="0.25"
              value={printHours}
              onChange={(e) => setPrintHours(Number(e.target.value))}
              className="input-field text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-500 dark:text-ink-300 mb-1">
              Consumo impresora (W)
            </label>
            <input
              type="number"
              min={0}
              step="10"
              value={printerWatts}
              onChange={(e) => setPrinterWatts(Number(e.target.value))}
              className="input-field text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-500 dark:text-ink-300 mb-1">
              Costo kWh ({currency})
            </label>
            <input
              type="number"
              min={0}
              step="0.01"
              value={kwhPrice}
              onChange={(e) => setKwhPrice(Number(e.target.value))}
              className="input-field text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-500 dark:text-ink-300 mb-1">
              Insumos extra ({currency})
            </label>
            <input
              type="number"
              min={0}
              step="0.5"
              value={extraHardwareCost}
              onChange={(e) => setExtraHardwareCost(Number(e.target.value))}
              className="input-field text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <div>
            <label className="block text-xs font-semibold text-ink-500 dark:text-ink-300 mb-1">
              Margen por fallos (%)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={failureRatePct}
              onChange={(e) => setFailureRatePct(Number(e.target.value))}
              className="input-field text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-500 dark:text-ink-300 mb-1">
              Margen / ganancia (%)
            </label>
            <input
              type="number"
              min={0}
              value={markupPct}
              onChange={(e) => setMarkupPct(Number(e.target.value))}
              className="input-field text-sm"
            />
          </div>
        </div>
      </div>

      {/* Results summary */}
      <div className="card-surface p-5 lg:col-span-5 flex flex-col justify-between gap-4 bg-gradient-to-br from-white to-brand-50/40 dark:from-surface-900 dark:to-brand-500/[0.06]">
        <div className="space-y-3">
          <h4 className="text-sm font-bold text-ink-900 dark:text-ink-50">Desglose estimado</h4>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-500 dark:text-ink-400">Material ({grams} g)</dt>
              <dd className="font-semibold text-ink-900 dark:text-ink-100">
                {formatCurrency(result.materialCost, currency)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-500 dark:text-ink-400">Electricidad ({printHours} h)</dt>
              <dd className="font-semibold text-ink-900 dark:text-ink-100">
                {formatCurrency(result.electricityCost, currency)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-500 dark:text-ink-400">Hardware / insumos</dt>
              <dd className="font-semibold text-ink-900 dark:text-ink-100">
                {formatCurrency(result.hardwareCost, currency)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-500 dark:text-ink-400">Colchón por fallos ({failureRatePct}%)</dt>
              <dd className="font-semibold text-ink-900 dark:text-ink-100">
                {formatCurrency(result.failureBufferCost, currency)}
              </dd>
            </div>
          </dl>
        </div>

        <div className="space-y-3 pt-4 border-t border-surface-200 dark:border-surface-700/70">
          <div className="flex items-baseline justify-between">
            <span className="text-xs uppercase tracking-wider font-semibold text-ink-400">
              Costo real de producción
            </span>
            <span className="text-xl font-bold text-ink-900 dark:text-ink-50">
              {formatCurrency(result.baseCost, currency)}
            </span>
          </div>

          <div className="rounded-xl bg-brand-500/12 border border-brand-500/30 p-3.5 flex items-baseline justify-between">
            <div>
              <div className="text-xs font-semibold text-brand-600 dark:text-brand-300">
                Precio sugerido (+{markupPct}%)
              </div>
              <div className="text-[11px] text-ink-400">
                Ganancia neta: {formatCurrency(result.profit, currency)}
              </div>
            </div>
            <span className="text-2xl font-extrabold text-brand-600 dark:text-brand-400">
              {formatCurrency(result.suggestedPrice, currency)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
