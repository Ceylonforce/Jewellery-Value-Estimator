import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Gem,
  ImagePlus,
  Layers,
  Minus,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Scale,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import {
  ARTICLE_TYPES,
  COMMON_KARATS,
  createBlankEstimate,
  createSampleEstimate,
  GEM_TYPES,
  GOLD_TYPES,
} from './constants';
import {
  CostingInput,
  GoldType,
  MetalMode,
  SavedEstimate,
  ShopSettings,
} from './types';
import { calculateCosting } from './utils/costing';
import {
  formatCurrency,
  formatInteger,
  formatWeight,
} from './utils/format';
import {
  exportBackupJson,
  loadHistory,
  loadSettings,
  saveHistory,
  saveSettings,
} from './utils/storage';
import { FormattedNumberInput } from './components/FormattedNumberInput';
import { PrintSheet } from './components/PrintSheet';
import { HistoryDrawer } from './components/HistoryDrawer';
import { SettingsModal } from './components/SettingsModal';

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export default function App() {
  const [settings, setSettings] = useState<ShopSettings>(() => loadSettings());
  const [history, setHistory] = useState<SavedEstimate[]>(() => loadHistory());
  const [input, setInput] = useState<CostingInput>(() =>
    createSampleEstimate(loadSettings())
  );

  const [historyOpen, setHistoryOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  // Persist settings & history offline automatically
  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  const result = useMemo(() => calculateCosting(input), [input]);
  const isGold = input.mode === 'gold';

  // Auto-update description when articleType or gemType changes (unless user manually edited description)
  const updateArticleOrGem = (
    field: 'articleType' | 'gemType',
    value: string
  ) => {
    setInput((prev) => {
      const next = { ...prev, [field]: value };
      if (!prev.descriptionManual) {
        const gemPart =
          next.gemType && !next.gemType.toLowerCase().startsWith('none')
            ? `${next.gemType} `
            : '';
        next.description = `${gemPart}${next.articleType}`.trim();
      }
      return next;
    });
  };

  const handleModeSwitch = (mode: MetalMode) => {
    if (mode === input.mode) return;
    setInput((prev) => ({
      ...prev,
      mode,
      silver:
        mode === 'silver'
          ? { weight: 0, rate: settings.defaultSilverRate }
          : prev.silver,
    }));
  };

  // Enforced alloy weight update so sum never exceeds Add Metal (owner's explicit rule)
  const updateAlloyMetal = (
    metal: 'silver' | 'copper' | 'alloy' | 'palladium',
    field: 'weight' | 'rate',
    value: number
  ) => {
    setInput((prev) => {
      if (field === 'rate') {
        return {
          ...prev,
          [metal]: { ...prev[metal], rate: value },
        };
      }
      // Calculate max allowed for this metal so total <= addMetalGrams
      const otherWeight =
        (metal !== 'silver' && prev.mode === 'gold' ? prev.silver.weight : 0) +
        (metal !== 'copper' ? prev.copper.weight : 0) +
        (metal !== 'alloy' ? prev.alloy.weight : 0) +
        (metal !== 'palladium' ? prev.palladium.weight : 0);

      const maxAllowed = Math.max(0, round2(result.addMetalGrams - otherWeight));
      const clamped = round2(Math.min(value, maxAllowed));

      return {
        ...prev,
        [metal]: { ...prev[metal], weight: clamped },
      };
    });
  };

  const fillRemainingMetal = (
    metal: 'silver' | 'copper' | 'alloy' | 'palladium'
  ) => {
    if (result.remainingMetalGrams <= 0) return;
    setInput((prev) => ({
      ...prev,
      [metal]: {
        ...prev[metal],
        weight: round2((prev[metal].weight || 0) + result.remainingMetalGrams),
      },
    }));
  };

  // Gem row handlers with optional target-carat cap
  const updateGemRow = (
    id: string,
    field: 'name' | 'ratePerCarat' | 'weightCarats',
    value: string | number
  ) => {
    setInput((prev) => {
      const updatedRows = prev.gemRows.map((row) => {
        if (row.id !== id) return row;
        if (field === 'weightCarats') {
          let w = Number(value) || 0;
          if (!prev.gemsWeightAutoSync && prev.gemsWeightCarats > 0) {
            const otherCarats = prev.gemRows
              .filter((r) => r.id !== id)
              .reduce((sum, r) => sum + (r.weightCarats || 0), 0);
            const maxAllowed = Math.max(0, round2(prev.gemsWeightCarats - otherCarats));
            w = round2(Math.min(w, maxAllowed));
          }
          return { ...row, weightCarats: w };
        }
        return { ...row, [field]: value };
      });

      const nextGemsWeight = prev.gemsWeightAutoSync
        ? round2(updatedRows.reduce((s, r) => s + (r.weightCarats || 0), 0))
        : prev.gemsWeightCarats;

      return {
        ...prev,
        gemRows: updatedRows,
        gemsWeightCarats: nextGemsWeight,
      };
    });
  };

  const fillRemainingGemCarats = (id: string) => {
    if (result.remainingGemCarats <= 0) return;
    setInput((prev) => ({
      ...prev,
      gemRows: prev.gemRows.map((r) =>
        r.id === id
          ? { ...r, weightCarats: round2((r.weightCarats || 0) + result.remainingGemCarats) }
          : r
      ),
    }));
  };

  const addGemRow = () => {
    setInput((prev) => ({
      ...prev,
      gemRows: [
        ...prev.gemRows,
        {
          id: `gem-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          name: `Gem ${prev.gemRows.length + 1}`,
          ratePerCarat: 0,
          weightCarats: 0,
        },
      ],
    }));
  };

  const removeGemRow = (id: string) => {
    setInput((prev) => {
      const remaining = prev.gemRows.filter((r) => r.id !== id);
      const nextGemsWeight = prev.gemsWeightAutoSync
        ? round2(remaining.reduce((s, r) => s + (r.weightCarats || 0), 0))
        : prev.gemsWeightCarats;
      return {
        ...prev,
        gemRows: remaining,
        gemsWeightCarats: nextGemsWeight,
      };
    });
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setInput((prev) => ({ ...prev, articlePhoto: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveEstimate = () => {
    const entry: SavedEstimate = {
      id: input.id,
      referenceNo: input.referenceNo,
      savedAt: new Date().toISOString(),
      input: { ...input },
      summary: {
        description: input.description || input.articleType,
        mode: input.mode,
        numberOfArticles: input.numberOfArticles,
        totalCost: result.totalCostOfArticles,
        costWithProfit: result.costWithProfit,
        eachArticleCost: result.eachArticleCost,
        eachArticleCostWithProfit: result.eachArticleCostWithProfit,
      },
    };
    setHistory((prev) => {
      const filtered = prev.filter((item) => item.id !== entry.id);
      return [entry, ...filtered];
    });
    showToast(`Saved estimate ${input.referenceNo} offline`);
  };

  const handleClear = () => {
    setInput(createBlankEstimate(settings, input.mode));
    showToast('Cleared form — ready for new costing');
  };

  const handleLoadSample = () => {
    setInput(createSampleEstimate(settings));
    showToast('Loaded sample: 6 White Gold Single Cluster Rings (14.2 Kt)');
  };

  const handleSaveSettings = (next: ShopSettings, applyToCurrent: boolean) => {
    setSettings(next);
    if (applyToCurrent) {
      setInput((prev) => ({
        ...prev,
        goldPrice8g: next.defaultGoldPrice8g,
        silverPureRatePerGram: next.defaultSilverRate,
        silver: { ...prev.silver, rate: next.defaultSilverRate },
        copper: { ...prev.copper, rate: next.defaultCopperRate },
        alloy: { ...prev.alloy, rate: next.defaultAlloyRate },
        palladium: { ...prev.palladium, rate: next.defaultPalladiumRate },
      }));
    }
    showToast('Shop profile & daily rates saved offline');
  };

  const handleImportBackup = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed.settings) {
          setSettings((prev) => ({ ...prev, ...parsed.settings }));
        }
        if (Array.isArray(parsed.history)) {
          setHistory(parsed.history);
        }
        showToast('Backup restored successfully');
      } catch {
        showToast('Invalid backup JSON file');
      }
    };
    reader.readAsText(file);
  };

  // Cost composition bar percentages
  const chargesTotal =
    (input.labourCharges || 0) +
    (input.stoneSettings || 0) +
    (input.platingCharges || 0) +
    (input.testingCharges || 0) +
    (input.otherCharges || 0);

  const compTotal = Math.max(1, result.totalCostOfArticles);
  const metalPct = Math.round((result.metalValueTotal / compTotal) * 100);
  const gemsPct = Math.round((result.totalGemsCost / compTotal) * 100);
  const chargesPct = Math.max(0, 100 - metalPct - gemsPct);

  const alloyRows: Array<{
    key: 'silver' | 'copper' | 'alloy' | 'palladium';
    label: string;
    amount: number;
  }> = [
    ...(isGold
      ? [{ key: 'silver' as const, label: 'Silver', amount: result.silverAmount }]
      : []),
    { key: 'copper', label: 'Copper', amount: result.copperAmount },
    { key: 'alloy', label: 'Alloy', amount: result.alloyAmount },
    { key: 'palladium', label: 'Palladium', amount: result.palladiumAmount },
  ];

  const alloyFillPct =
    result.addMetalGrams > 0
      ? Math.min(100, Math.round((result.totalAddedMetalGrams / result.addMetalGrams) * 100))
      : 100;

  return (
    <>
      {/* Main Interactive Screen UI */}
      <div className="no-print min-h-screen flex flex-col bg-[#FAFAF9] text-stone-900">
        {/* Top Executive Bar */}
        <header className="sticky top-0 z-30 border-b border-amber-700/30 bg-[#1C1917] text-white shadow-md">
          <div className="mx-auto flex max-w-[1520px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
            {/* Brand Identity */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 text-stone-950 shadow-inner">
                <Gem className="h-5 w-5" strokeWidth={2.2} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="font-brand truncate text-base sm:text-lg font-semibold tracking-wide text-amber-50">
                    {settings.shopName}
                  </h1>
                  <span
                    title="Works 100% offline — all data stored locally on this PC"
                    className="hidden sm:inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-emerald-300"
                  >
                    <WifiOff className="h-2.5 w-2.5" />
                    Offline
                  </span>
                </div>
                <p className="truncate text-[11px] text-stone-400">
                  {settings.shopSubtitle || 'Jewellery Manufacturing Cost Estimator'} •{' '}
                  <span className="font-mono text-stone-300">{input.referenceNo}</span>
                </p>
              </div>
            </div>

            {/* Gold / Silver Mode Switcher */}
            <div className="flex items-center rounded-xl bg-stone-800/90 p-1 border border-stone-700/80">
              <button
                type="button"
                onClick={() => handleModeSwitch('gold')}
                className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  isGold
                    ? 'bg-gradient-to-b from-amber-500 to-amber-600 text-stone-950 shadow-sm'
                    : 'text-stone-300 hover:text-white'
                }`}
              >
                Gold Costing
              </button>
              <button
                type="button"
                onClick={() => handleModeSwitch('silver')}
                className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  !isGold
                    ? 'bg-gradient-to-b from-slate-200 to-slate-300 text-stone-950 shadow-sm'
                    : 'text-stone-300 hover:text-white'
                }`}
              >
                Silver Costing
              </button>
            </div>

            {/* Action Toolbar */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={handleLoadSample}
                title="Load sample 6-ring Blue Sapphire & Diamond costing"
                className="hidden md:flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-700 bg-stone-800/70 px-2.5 py-1.5 text-xs font-medium text-amber-200 transition-colors hover:bg-stone-700"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Sample
              </button>

              <button
                type="button"
                onClick={() => setHistoryOpen(true)}
                className="relative flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-700 bg-stone-800/70 px-2.5 py-1.5 text-xs font-medium text-stone-200 transition-colors hover:bg-stone-700"
              >
                <Clock className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">History</span>
                {history.length > 0 && (
                  <span className="rounded-full bg-amber-500/20 px-1.5 py-0.2 text-[10px] font-semibold text-amber-300">
                    {history.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-700 bg-stone-800/70 px-2.5 py-1.5 text-xs font-medium text-stone-200 transition-colors hover:bg-stone-700"
              >
                <Settings className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Rates</span>
              </button>

              <button
                type="button"
                onClick={handleSaveEstimate}
                className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-500"
              >
                <Save className="h-3.5 w-3.5" />
                Save
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-amber-500"
              >
                <Printer className="h-3.5 w-3.5" />
                Print
              </button>

              <button
                type="button"
                onClick={handleClear}
                title="Clear all fields for a new estimate"
                className="flex cursor-pointer items-center gap-1 rounded-lg border border-stone-700 bg-stone-800/70 px-2.5 py-1.5 text-xs font-medium text-stone-300 transition-colors hover:border-red-500/50 hover:bg-red-950/50 hover:text-red-200"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">Clear</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="mx-auto w-full max-w-[1520px] flex-1 p-4 sm:p-5 lg:p-6">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
            {/* LEFT + CENTER WORKSPACE (9 cols on xl, 8 on lg) */}
            <div className="space-y-5 lg:col-span-8 xl:col-span-9">
              {/* ROW 1: Article Info + Metal & Alloy Mixing */}
              <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                {/* CARD 1: Article Details & Photo */}
                <section className="xl:col-span-5 rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs">
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Layers className="h-4 w-4 text-amber-700" />
                      <h2 className="text-sm font-semibold text-stone-900">
                        Article Information
                      </h2>
                    </div>
                    <span className="font-mono text-[11px] text-stone-400">
                      {input.referenceNo}
                    </span>
                  </div>

                  <div className="space-y-3.5">
                    {/* Type of Article */}
                    <div>
                      <label
                        htmlFor="article-type"
                        className="mb-1 block text-xs font-medium text-stone-600"
                      >
                        Type of Article
                      </label>
                      <input
                        id="article-type"
                        list="article-types-list"
                        value={input.articleType}
                        onChange={(e) =>
                          updateArticleOrGem('articleType', e.target.value)
                        }
                        placeholder="Select or type article..."
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-900 outline-none transition-all focus:border-amber-700 focus:ring-2 focus:ring-amber-700/15"
                      />
                      <datalist id="article-types-list">
                        {ARTICLE_TYPES.map((t) => (
                          <option key={t} value={t} />
                        ))}
                      </datalist>
                    </div>

                    {/* Type of Gems */}
                    <div>
                      <label
                        htmlFor="gem-type"
                        className="mb-1 block text-xs font-medium text-stone-600"
                      >
                        Type of Gems
                      </label>
                      <input
                        id="gem-type"
                        list="gem-types-list"
                        value={input.gemType}
                        onChange={(e) =>
                          updateArticleOrGem('gemType', e.target.value)
                        }
                        placeholder="Select or type gems..."
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-900 outline-none transition-all focus:border-amber-700 focus:ring-2 focus:ring-amber-700/15"
                      />
                      <datalist id="gem-types-list">
                        {GEM_TYPES.map((g) => (
                          <option key={g} value={g} />
                        ))}
                      </datalist>
                    </div>

                    {/* Description */}
                    <div>
                      <div className="mb-1 flex items-center justify-between">
                        <label
                          htmlFor="description"
                          className="text-xs font-medium text-stone-600"
                        >
                          Description
                        </label>
                        {input.descriptionManual && (
                          <button
                            type="button"
                            onClick={() =>
                              setInput((prev) => ({
                                ...prev,
                                descriptionManual: false,
                                description: `${
                                  prev.gemType &&
                                  !prev.gemType.toLowerCase().startsWith('none')
                                    ? `${prev.gemType} `
                                    : ''
                                }${prev.articleType}`.trim(),
                              }))
                            }
                            className="cursor-pointer text-[11px] font-medium text-amber-700 hover:underline"
                          >
                            Auto-fill
                          </button>
                        )}
                      </div>
                      <input
                        id="description"
                        type="text"
                        value={input.description}
                        onChange={(e) =>
                          setInput((prev) => ({
                            ...prev,
                            description: e.target.value,
                            descriptionManual: true,
                          }))
                        }
                        placeholder="e.g., Blue Sapphire & Diamond Single Cluster Ring"
                        className="w-full rounded-lg border border-stone-200 bg-stone-50/70 px-3 py-2 text-sm text-stone-900 outline-none transition-all focus:border-amber-700 focus:bg-white focus:ring-2 focus:ring-amber-700/15"
                      />
                    </div>

                    {/* Article Design Photo */}
                    <div>
                      <div className="mb-1 flex items-center justify-between">
                        <span className="text-xs font-medium text-stone-600">
                          Article Design Photo
                        </span>
                        {input.articlePhoto && (
                          <button
                            type="button"
                            onClick={() =>
                              setInput((prev) => ({ ...prev, articlePhoto: null }))
                            }
                            className="flex cursor-pointer items-center gap-1 text-[11px] font-medium text-red-600 hover:underline"
                          >
                            <X className="h-3 w-3" />
                            Remove
                          </button>
                        )}
                      </div>

                      {input.articlePhoto ? (
                        <div className="group relative flex h-28 items-center justify-center overflow-hidden rounded-xl border border-stone-200 bg-stone-50">
                          <img
                            src={input.articlePhoto}
                            alt="Article Design"
                            className="h-full w-full object-contain p-1.5"
                          />
                          <button
                            type="button"
                            onClick={() => photoInputRef.current?.click()}
                            className="absolute inset-0 flex cursor-pointer items-center justify-center bg-stone-900/55 text-xs font-medium text-white opacity-0 transition-opacity group-hover:opacity-100"
                          >
                            Change Design Image
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => photoInputRef.current?.click()}
                          className="flex h-24 w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-stone-300 bg-stone-50/60 text-stone-500 transition-colors hover:border-amber-700/60 hover:bg-amber-50/40 hover:text-amber-900"
                        >
                          <ImagePlus className="h-5 w-5" />
                          <span className="text-xs font-medium">
                            Attach Design Photo (appears on Print Sheet)
                          </span>
                        </button>
                      )}
                      <input
                        ref={photoInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handlePhotoUpload}
                      />
                    </div>
                  </div>
                </section>

                {/* CARD 2: Gold / Silver Rate & Alloy Mixing */}
                <section className="xl:col-span-7 rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Scale className="h-4 w-4 text-amber-700" />
                      <h2 className="text-sm font-semibold text-stone-900">
                        {isGold
                          ? 'Gold Rate & Alloy Mixing (Per 8g 24K)'
                          : 'Silver Rate & Alloy Mixing (Per 10g Pure)'}
                      </h2>
                    </div>

                    {/* Allocation Status Pill */}
                    {result.addMetalGrams > 0 && (
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                          result.metalMixBalanced
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : result.metalMixOverAllocated
                            ? 'bg-red-50 text-red-700 border border-red-200'
                            : 'bg-amber-50 text-amber-900 border border-amber-200'
                        }`}
                      >
                        {result.metalMixBalanced ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                        )}
                        {result.metalMixBalanced
                          ? `Alloy Balanced (${formatWeight(result.totalAddedMetalGrams)} g)`
                          : `${formatWeight(result.remainingMetalGrams)} g remaining`}
                      </span>
                    )}
                  </div>

                  {/* Primary Metal Controls */}
                  {isGold ? (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                      <div className="sm:col-span-5">
                        <label className="mb-1 block text-xs font-medium text-stone-600">
                          24K Gold (8g / 1 Sovereign)
                        </label>
                        <FormattedNumberInput
                          value={input.goldPrice8g}
                          onChange={(v) =>
                            setInput((prev) => ({ ...prev, goldPrice8g: v }))
                          }
                          prefix="Rs."
                          allowDecimals={false}
                          inputClassName="text-base font-bold text-stone-900"
                        />
                      </div>

                      <div className="sm:col-span-4">
                        <label className="mb-1 block text-xs font-medium text-stone-600">
                          Gold Type
                        </label>
                        <select
                          value={input.goldType}
                          onChange={(e) =>
                            setInput((prev) => ({
                              ...prev,
                              goldType: e.target.value as GoldType,
                            }))
                          }
                          className="w-full cursor-pointer rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-sm font-medium text-stone-900 outline-none focus:border-amber-700 focus:ring-2 focus:ring-amber-700/15"
                        >
                          {GOLD_TYPES.map((gt) => (
                            <option key={gt} value={gt}>
                              {gt}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-3">
                        <label className="mb-1 block text-xs font-medium text-stone-600">
                          Karat
                        </label>
                        <FormattedNumberInput
                          value={input.karat}
                          onChange={(v) =>
                            setInput((prev) => ({
                              ...prev,
                              karat: Math.min(24, v),
                            }))
                          }
                          max={24}
                          suffix="Kt"
                          inputClassName="font-bold"
                        />
                      </div>

                      {/* Quick Karat Chips */}
                      <div className="sm:col-span-12 flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] text-stone-400 mr-1">
                          Quick Karat:
                        </span>
                        {COMMON_KARATS.map((k) => (
                          <button
                            key={k}
                            type="button"
                            onClick={() =>
                              setInput((prev) => ({ ...prev, karat: k }))
                            }
                            className={`cursor-pointer rounded-md px-2 py-0.5 font-mono text-[11px] font-medium transition-colors ${
                              input.karat === k
                                ? 'bg-stone-900 text-amber-300'
                                : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                            }`}
                          >
                            {k}K
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-stone-600">
                          Pure Silver Rate (Per Gram)
                        </label>
                        <FormattedNumberInput
                          value={input.silverPureRatePerGram}
                          onChange={(v) =>
                            setInput((prev) => ({
                              ...prev,
                              silverPureRatePerGram: v,
                            }))
                          }
                          prefix="Rs."
                          inputClassName="text-base font-bold"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-stone-600">
                          Silver Purity (%)
                        </label>
                        <FormattedNumberInput
                          value={input.silverPurityPercent}
                          onChange={(v) =>
                            setInput((prev) => ({
                              ...prev,
                              silverPurityPercent: Math.min(100, v),
                            }))
                          }
                          max={100}
                          suffix="%"
                          inputClassName="font-bold"
                        />
                      </div>
                    </div>
                  )}

                  {/* Derived Rates Strip */}
                  <div className="mt-4 grid grid-cols-3 gap-2.5 rounded-xl border border-amber-200/70 bg-amber-50/50 p-3 tabular-nums">
                    <div>
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-900/70">
                        Add Metal Needed
                      </div>
                      <div className="mt-0.5 font-mono text-base font-bold text-stone-900">
                        {formatWeight(result.addMetalGrams)}{' '}
                        <span className="text-xs font-normal text-stone-500">g</span>
                      </div>
                    </div>
                    <div className="border-x border-amber-200/80 px-2.5">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-900/70">
                        Per Gram ({isGold ? `${input.karat}Kt` : `${input.silverPurityPercent}%`})
                      </div>
                      <div className="mt-0.5 font-mono text-base font-bold text-amber-900">
                        Rs. {formatCurrency(result.perGramRate)}
                      </div>
                    </div>
                    <div className="pl-1">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-900/70">
                        Sovereign Rate (8g)
                      </div>
                      <div className="mt-0.5 font-mono text-base font-bold text-stone-900">
                        Rs. {formatCurrency(result.sovereignRate)}
                      </div>
                    </div>
                  </div>

                  {/* Alloy Allocation Progress Bar */}
                  {result.addMetalGrams > 0 && (
                    <div className="mt-3.5">
                      <div className="mb-1 flex items-center justify-between text-[11px] text-stone-500 tabular-nums">
                        <span>
                          Added Metals Allocation:{' '}
                          <strong className="font-mono text-stone-800">
                            {formatWeight(result.totalAddedMetalGrams)} g
                          </strong>{' '}
                          / {formatWeight(result.addMetalGrams)} g
                        </span>
                        <span>{alloyFillPct}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            result.metalMixBalanced
                              ? 'bg-emerald-600'
                              : result.metalMixOverAllocated
                              ? 'bg-red-500'
                              : 'bg-amber-600'
                          }`}
                          style={{ width: `${alloyFillPct}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Added Metals Table */}
                  <div className="mt-3.5 overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-stone-200 text-left text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                          <th className="pb-2 pr-2">Metal</th>
                          <th className="pb-2 px-2">Weight (g)</th>
                          <th className="pb-2 px-2">Rate (Rs./g)</th>
                          <th className="pb-2 pl-2 text-right">Amount (Rs.)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {alloyRows.map(({ key, label, amount }) => {
                          const entry = input[key];
                          return (
                            <tr key={key}>
                              <td className="py-2 pr-2 font-medium text-stone-800">
                                {label}
                              </td>
                              <td className="py-2 px-2">
                                <div className="flex items-center gap-1.5">
                                  <FormattedNumberInput
                                    value={entry.weight}
                                    onChange={(v) =>
                                      updateAlloyMetal(key, 'weight', v)
                                    }
                                    suffix="g"
                                    disabled={result.addMetalGrams === 0}
                                    className="w-28"
                                  />
                                  {result.remainingMetalGrams > 0.005 && (
                                    <button
                                      type="button"
                                      onClick={() => fillRemainingMetal(key)}
                                      title={`Add remaining ${formatWeight(result.remainingMetalGrams)}g to ${label}`}
                                      className="cursor-pointer whitespace-nowrap rounded-md bg-amber-100/80 px-1.5 py-1 font-mono text-[10px] font-semibold text-amber-900 transition-colors hover:bg-amber-200"
                                    >
                                      +{formatWeight(result.remainingMetalGrams)}
                                    </button>
                                  )}
                                </div>
                              </td>
                              <td className="py-2 px-2">
                                <FormattedNumberInput
                                  value={entry.rate}
                                  onChange={(v) =>
                                    updateAlloyMetal(key, 'rate', v)
                                  }
                                  suffix="Rs."
                                  allowDecimals={false}
                                  className="w-32"
                                />
                              </td>
                              <td className="py-2 pl-2 text-right font-mono font-semibold text-stone-800 tabular-nums">
                                {amount > 0 ? formatCurrency(amount) : '—'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>

              {/* ROW 2: Details of Article + Cost of Article */}
              <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                {/* CARD 3: Details of Article (Weights & Wastage) */}
                <section className="xl:col-span-5 rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-stone-900">
                      Details of Article
                    </h2>
                    <span className="text-[11px] text-stone-400">
                      1 Ct. = 0.20 g
                    </span>
                  </div>

                  <div className="space-y-3">
                    {/* Number of Articles */}
                    <div className="flex items-center justify-between gap-3">
                      <label className="text-xs font-medium text-stone-700">
                        Number of Articles
                      </label>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setInput((prev) => ({
                              ...prev,
                              numberOfArticles: Math.max(
                                1,
                                prev.numberOfArticles - 1
                              ),
                            }))
                          }
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-stone-300 bg-stone-50 text-stone-700 hover:bg-stone-200"
                          aria-label="Decrease articles"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <FormattedNumberInput
                          value={input.numberOfArticles}
                          onChange={(v) =>
                            setInput((prev) => ({
                              ...prev,
                              numberOfArticles: Math.max(1, Math.floor(v || 1)),
                            }))
                          }
                          allowDecimals={false}
                          min={1}
                          className="w-20"
                          inputClassName="text-center font-bold"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setInput((prev) => ({
                              ...prev,
                              numberOfArticles: prev.numberOfArticles + 1,
                            }))
                          }
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-stone-300 bg-stone-50 text-stone-700 hover:bg-stone-200"
                          aria-label="Increase articles"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Total Weight */}
                    <div className="flex items-center justify-between gap-3">
                      <label className="text-xs font-medium text-stone-700">
                        Total Weight (Lot)
                      </label>
                      <FormattedNumberInput
                        value={input.totalWeightGrams}
                        onChange={(v) =>
                          setInput((prev) => ({ ...prev, totalWeightGrams: v }))
                        }
                        suffix="g"
                        className="w-36"
                      />
                    </div>

                    {/* Gems Weight + Auto Sync Toggle */}
                    <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-stone-700">
                          Gems Weight
                        </span>
                        <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-stone-600">
                          <input
                            type="checkbox"
                            checked={input.gemsWeightAutoSync}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              setInput((prev) => ({
                                ...prev,
                                gemsWeightAutoSync: checked,
                                gemsWeightCarats: checked
                                  ? round2(
                                      prev.gemRows.reduce(
                                        (s, r) => s + (r.weightCarats || 0),
                                        0
                                      )
                                    )
                                  : prev.gemsWeightCarats,
                              }));
                            }}
                            className="h-3.5 w-3.5 accent-amber-700"
                          />
                          Auto-sum from gems
                        </label>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <FormattedNumberInput
                          value={result.effectiveGemsCarats}
                          onChange={(v) =>
                            setInput((prev) => ({
                              ...prev,
                              gemsWeightAutoSync: false,
                              gemsWeightCarats: v,
                            }))
                          }
                          disabled={input.gemsWeightAutoSync}
                          suffix="Ct."
                        />
                        <div className="flex items-center justify-end rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 font-mono text-sm font-medium text-stone-700 tabular-nums">
                          {formatWeight(result.gemsWeightGrams)}{' '}
                          <span className="ml-1 text-xs text-stone-400">g</span>
                        </div>
                      </div>
                      {result.gemsCaratsMismatch && (
                        <p className="flex items-center gap-1 text-[11px] font-medium text-amber-800">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                          Gem rows total {formatWeight(result.totalGemRowsCarats)} Ct. (
                          {formatWeight(result.remainingGemCarats)} Ct. remaining)
                        </p>
                      )}
                    </div>

                    {/* Net Gold Weight */}
                    <div className="flex items-center justify-between gap-3 rounded-lg bg-stone-100/80 px-3 py-2">
                      <span className="text-xs font-semibold text-stone-700">
                        Net {isGold ? 'Gold' : 'Silver'} Weight
                      </span>
                      <span className="font-mono text-sm font-bold text-stone-900 tabular-nums">
                        {formatWeight(result.netGoldWeight)} g
                      </span>
                    </div>

                    {/* Wastage % */}
                    <div className="flex items-center justify-between gap-3">
                      <label className="text-xs font-medium text-stone-700">
                        Wastage
                      </label>
                      <div className="flex items-center gap-2">
                        <FormattedNumberInput
                          value={input.wastagePercent}
                          onChange={(v) =>
                            setInput((prev) => ({ ...prev, wastagePercent: v }))
                          }
                          suffix="%"
                          className="w-24"
                        />
                        <div className="w-20 rounded-lg border border-stone-200 bg-stone-50 px-2 py-1.5 text-right font-mono text-xs font-semibold text-stone-700 tabular-nums">
                          {formatWeight(result.wastageGrams)} g
                        </div>
                      </div>
                    </div>

                    {/* Other Wastage */}
                    <div className="flex items-center justify-between gap-3">
                      <label className="text-xs font-medium text-stone-700">
                        Other Wastage
                      </label>
                      <FormattedNumberInput
                        value={input.otherWastageGrams}
                        onChange={(v) =>
                          setInput((prev) => ({
                            ...prev,
                            otherWastageGrams: v,
                          }))
                        }
                        suffix="g"
                        className="w-36"
                      />
                    </div>

                    {/* Gross Weight + Toggle */}
                    <div className="rounded-xl border border-amber-200/80 bg-amber-50/40 p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-stone-800">
                          Gross Weight (Billed)
                        </span>
                        <span className="font-mono text-base font-bold text-amber-900 tabular-nums">
                          {formatWeight(result.grossWeight)} g
                        </span>
                      </div>
                      <label className="flex cursor-pointer items-center gap-2 text-[11px] text-stone-600">
                        <input
                          type="checkbox"
                          checked={input.includeWastageInGoldValue}
                          onChange={(e) =>
                            setInput((prev) => ({
                              ...prev,
                              includeWastageInGoldValue: e.target.checked,
                            }))
                          }
                          className="h-3.5 w-3.5 accent-amber-700"
                        />
                        Include {input.wastagePercent}% wastage (
                        {formatWeight(result.wastageGrams)} g) in{' '}
                        {isGold ? 'Gold' : 'Silver'} Value
                      </label>
                    </div>

                    {/* Average Weight per Article */}
                    <div className="flex items-center justify-between rounded-lg border border-stone-200 px-3 py-2">
                      <span className="text-xs font-medium text-stone-600">
                        Average Weight / Article
                      </span>
                      <span className="font-mono text-sm font-semibold text-stone-900 tabular-nums">
                        {formatWeight(result.averageWeightPerArticle)} g
                      </span>
                    </div>
                  </div>
                </section>

                {/* CARD 4: Cost of Article (Metals, Gems & Charges) */}
                <section className="xl:col-span-7 rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-stone-900">
                      Cost of Article
                    </h2>
                    <button
                      type="button"
                      onClick={addGemRow}
                      className="flex cursor-pointer items-center gap-1 rounded-lg border border-amber-700/30 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Gem
                    </button>
                  </div>

                  {/* Gold / Silver Value Row */}
                  <div className="mb-4 rounded-xl border border-stone-200 bg-stone-50/80 p-3">
                    <div className="grid grid-cols-12 items-center gap-2">
                      <div className="col-span-5">
                        <div className="text-xs font-semibold text-stone-900">
                          {isGold ? 'Gold Value' : 'Silver Value'}
                        </div>
                        <div className="font-mono text-[11px] text-stone-500">
                          {formatWeight(result.grossWeight)} g × Rs.{' '}
                          {formatInteger(result.perGramRate)}
                        </div>
                      </div>
                      <div className="col-span-4 text-right">
                        <div className="text-[10px] uppercase tracking-wider text-stone-400">
                          Lot Total
                        </div>
                        <div className="font-mono text-sm font-bold text-stone-900 tabular-nums">
                          Rs. {formatCurrency(result.metalValueTotal)}
                        </div>
                      </div>
                      <div className="col-span-3 text-right border-l border-stone-200 pl-2">
                        <div className="text-[10px] uppercase tracking-wider text-stone-400">
                          Each
                        </div>
                        <div className="font-mono text-xs font-semibold text-stone-700 tabular-nums">
                          {formatCurrency(result.metalValueEach)}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Gem Rows */}
                  <div className="mb-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
                        Gemstones
                      </span>
                      <span className="font-mono text-[11px] text-stone-500">
                        Total: {formatWeight(result.totalGemRowsCarats)} Ct.
                      </span>
                    </div>

                    {input.gemRows.map((gem, idx) => {
                      const rowRes = result.gemRowResults[idx];
                      return (
                        <div
                          key={gem.id}
                          className="rounded-xl border border-stone-200/90 bg-white p-3 transition-colors hover:border-stone-300"
                        >
                          <div className="grid grid-cols-12 items-end gap-2">
                            <div className="col-span-12 sm:col-span-3">
                              <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                                Gem Name
                              </label>
                              <input
                                type="text"
                                value={gem.name}
                                onChange={(e) =>
                                  updateGemRow(gem.id, 'name', e.target.value)
                                }
                                placeholder="e.g., Blue Sapphire"
                                className="w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs font-semibold text-stone-900 outline-none focus:border-amber-700 focus:ring-2 focus:ring-amber-700/15"
                              />
                            </div>

                            <div className="col-span-6 sm:col-span-3">
                              <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                                Per Ct. (Rs.)
                              </label>
                              <FormattedNumberInput
                                value={gem.ratePerCarat}
                                onChange={(v) =>
                                  updateGemRow(gem.id, 'ratePerCarat', v)
                                }
                                allowDecimals={false}
                              />
                            </div>

                            <div className="col-span-6 sm:col-span-3">
                              <div className="mb-1 flex items-center justify-between">
                                <label className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                                  Weight
                                </label>
                                {!input.gemsWeightAutoSync &&
                                  result.remainingGemCarats > 0.005 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        fillRemainingGemCarats(gem.id)
                                      }
                                      className="cursor-pointer font-mono text-[10px] font-semibold text-amber-800 hover:underline"
                                    >
                                      +{formatWeight(result.remainingGemCarats)}
                                    </button>
                                  )}
                              </div>
                              <FormattedNumberInput
                                value={gem.weightCarats}
                                onChange={(v) =>
                                  updateGemRow(gem.id, 'weightCarats', v)
                                }
                                suffix="Ct."
                              />
                            </div>

                            <div className="col-span-12 sm:col-span-3 flex items-center justify-between sm:justify-end gap-1.5 pt-1 sm:pt-0">
                              <div className="text-right tabular-nums whitespace-nowrap">
                                <div className="font-mono text-xs font-bold text-stone-900">
                                  {formatInteger(rowRes?.total || 0)}
                                </div>
                                <div className="font-mono text-[10px] text-stone-500">
                                  {formatInteger(rowRes?.each || 0)} /ea
                                </div>
                              </div>
                              {input.gemRows.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => removeGemRow(gem.id)}
                                  className="shrink-0 cursor-pointer rounded-md p-1 text-stone-400 hover:bg-red-50 hover:text-red-600"
                                  title="Remove gem row"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Workshop & Other Charges */}
                  <div className="space-y-2.5 border-t border-stone-200 pt-4">
                    <div className="grid grid-cols-12 text-[11px] font-bold uppercase tracking-wider text-stone-400">
                      <span className="col-span-5">Making &amp; Charges</span>
                      <span className="col-span-4 text-right pr-2">
                        Lot Total (Rs.)
                      </span>
                      <span className="col-span-3 text-right">
                        Each ({formatInteger(input.numberOfArticles)})
                      </span>
                    </div>

                    {(
                      [
                        {
                          key: 'labourCharges',
                          label: 'Labour Charges',
                          each: result.labourEach,
                        },
                        {
                          key: 'stoneSettings',
                          label: 'Stone Settings',
                          each: result.stoneSettingsEach,
                        },
                        {
                          key: 'platingCharges',
                          label: 'Plating Charges',
                          each: result.platingEach,
                        },
                        {
                          key: 'testingCharges',
                          label: 'Testing Charges',
                          each: result.testingEach,
                        },
                        {
                          key: 'otherCharges',
                          label: 'Other Charges (Transport / Misc)',
                          each: result.otherChargesEach,
                        },
                      ] as const
                    ).map((charge) => (
                      <div
                        key={charge.key}
                        className="grid grid-cols-12 items-center gap-2"
                      >
                        <label className="col-span-5 text-xs font-medium text-stone-700">
                          {charge.label}
                        </label>
                        <div className="col-span-4">
                          <FormattedNumberInput
                            value={input[charge.key]}
                            onChange={(v) =>
                              setInput((prev) => ({ ...prev, [charge.key]: v }))
                            }
                            allowDecimals={false}
                            suffix="Rs."
                          />
                        </div>
                        <div className="col-span-3 text-right font-mono text-xs font-semibold text-stone-600 tabular-nums">
                          {charge.each > 0 ? formatCurrency(charge.each) : '—'}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Optional Notes */}
                  <div className="mt-4 border-t border-stone-100 pt-3">
                    <label className="mb-1 block text-xs font-medium text-stone-500">
                      Workshop Notes / Remarks (shown on Print Sheet)
                    </label>
                    <input
                      type="text"
                      value={input.notes}
                      onChange={(e) =>
                        setInput((prev) => ({ ...prev, notes: e.target.value }))
                      }
                      placeholder="Optional notes, goldsmith name, customer order ref..."
                      className="w-full rounded-lg border border-stone-200 bg-stone-50/70 px-3 py-1.5 text-xs text-stone-800 outline-none focus:border-amber-700 focus:bg-white focus:ring-2 focus:ring-amber-700/15"
                    />
                  </div>
                </section>
              </div>
            </div>

            {/* RIGHT STICKY SUMMARY COLUMN (3 cols on xl, 4 on lg) */}
            <aside className="space-y-4 lg:sticky lg:top-[76px] lg:col-span-4 xl:col-span-3">
              {/* LOT SUMMARY CARD */}
              <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                    Lot Summary
                  </span>
                  <span className="rounded-full bg-stone-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-stone-700">
                    {formatInteger(input.numberOfArticles)} pcs
                  </span>
                </div>

                {/* Cost of Articles */}
                <div className="rounded-xl bg-stone-50 p-3.5 border border-stone-200/80">
                  <div className="text-[11px] font-medium text-stone-500">
                    Cost of Articles (Total Lot)
                  </div>
                  <div className="mt-0.5 font-mono text-2xl font-bold tracking-tight text-stone-900 tabular-nums">
                    Rs. {formatCurrency(result.totalCostOfArticles)}
                  </div>
                </div>

                {/* Profit % Control */}
                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-semibold text-stone-700">
                      Profit Margin
                    </label>
                    <FormattedNumberInput
                      value={input.profitPercent}
                      onChange={(v) =>
                        setInput((prev) => ({ ...prev, profitPercent: v }))
                      }
                      suffix="%"
                      className="w-24"
                      inputClassName="font-bold text-amber-900"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    {[5, 10, 15, 20, 25].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() =>
                          setInput((prev) => ({ ...prev, profitPercent: pct }))
                        }
                        className={`flex-1 cursor-pointer rounded-md py-1 font-mono text-[11px] font-semibold transition-colors ${
                          input.profitPercent === pct
                            ? 'bg-amber-700 text-white'
                            : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                </div>

                {/* Profit Amount & Cost with Profit */}
                <div className="mt-4 space-y-2 border-t border-stone-200 pt-3.5 tabular-nums">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-stone-500">Profit Amount</span>
                    <span className="font-mono font-semibold text-emerald-700">
                      + Rs. {formatCurrency(result.profitAmount)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-stone-800">
                      Cost with Profit
                    </span>
                    <span className="font-mono text-lg font-bold text-amber-900">
                      Rs. {formatCurrency(result.costWithProfit)}
                    </span>
                  </div>
                </div>
              </div>

              {/* EACH ARTICLE LUXURY DARK CARD */}
              <div className="rounded-2xl border border-amber-700/40 bg-gradient-to-b from-[#1C1917] to-[#141210] p-5 text-white shadow-lg">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                    Each Article
                  </span>
                  <span className="font-mono text-xs text-stone-400">
                    ÷ {formatInteger(input.numberOfArticles)}
                  </span>
                </div>

                {/* Break-even floor */}
                <div className="rounded-xl border border-stone-700/80 bg-stone-900/80 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-stone-400">
                      Article Cost (Min Break-even)
                    </span>
                    <ShieldCheck className="h-3.5 w-3.5 text-stone-400" />
                  </div>
                  <div className="mt-1 font-mono text-xl font-bold text-stone-100 tabular-nums">
                    Rs. {formatCurrency(result.eachArticleCost)}
                  </div>
                  <p className="mt-1 text-[10px] text-stone-400">
                    Selling below this price results in a loss
                  </p>
                </div>

                {/* Selling Price with Profit */}
                <div className="mt-3 rounded-xl border border-amber-500/40 bg-gradient-to-br from-amber-500/15 to-amber-700/10 p-3.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                    Article Cost with Profit
                  </div>
                  <div className="mt-1 font-mono text-2xl font-bold text-amber-300 tabular-nums">
                    Rs. {formatCurrency(result.eachArticleCostWithProfit)}
                  </div>
                  <div className="mt-1 text-[10px] text-amber-200/70">
                    Includes {input.profitPercent}% margin (+Rs.{' '}
                    {formatInteger(
                      result.eachArticleCostWithProfit - result.eachArticleCost
                    )}
                    /ea)
                  </div>
                </div>

                {/* Quick Print & Save inside summary */}
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2.5 text-xs font-bold text-stone-950 transition-colors hover:bg-amber-400"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Print Sheet
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveEstimate}
                    className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-stone-600 bg-stone-800 px-3 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-stone-700"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Save Offline
                  </button>
                </div>
              </div>

              {/* COST COMPOSITION BREAKDOWN BAR */}
              <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs">
                <div className="mb-2.5 text-xs font-semibold text-stone-700">
                  Cost Composition
                </div>
                <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-stone-100">
                  <div
                    className="bg-amber-600 transition-all duration-300"
                    style={{ width: `${metalPct}%` }}
                    title={`Metal: ${metalPct}%`}
                  />
                  <div
                    className="bg-sky-600 transition-all duration-300"
                    style={{ width: `${gemsPct}%` }}
                    title={`Gems: ${gemsPct}%`}
                  />
                  <div
                    className="bg-stone-600 transition-all duration-300"
                    style={{ width: `${chargesPct}%` }}
                    title={`Charges: ${chargesPct}%`}
                  />
                </div>
                <div className="mt-3 space-y-1.5 text-[11px] tabular-nums">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-stone-600">
                      <span className="h-2 w-2 rounded-full bg-amber-600" />
                      {isGold ? 'Gold' : 'Silver'} ({metalPct}%)
                    </span>
                    <span className="font-mono font-semibold text-stone-800">
                      Rs. {formatInteger(result.metalValueTotal)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-stone-600">
                      <span className="h-2 w-2 rounded-full bg-sky-600" />
                      Gems ({gemsPct}%)
                    </span>
                    <span className="font-mono font-semibold text-stone-800">
                      Rs. {formatInteger(result.totalGemsCost)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-stone-600">
                      <span className="h-2 w-2 rounded-full bg-stone-600" />
                      Making &amp; Charges ({chargesPct}%)
                    </span>
                    <span className="font-mono font-semibold text-stone-800">
                      Rs. {formatInteger(chargesTotal)}
                    </span>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </main>
      </div>

      {/* Dedicated A4 Print Layout */}
      <PrintSheet input={input} result={result} settings={settings} />

      {/* History Drawer */}
      <HistoryDrawer
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        estimates={history}
        onLoad={(est) => {
          setInput(est.input);
          showToast(`Loaded estimate ${est.referenceNo}`);
        }}
        onDelete={(id) => {
          setHistory((prev) => prev.filter((e) => e.id !== id));
          showToast('Deleted saved estimate');
        }}
        onExportBackup={() => {
          exportBackupJson(settings, history);
          showToast('Exported offline JSON backup');
        }}
        onImportBackup={handleImportBackup}
      />

      {/* Settings & Default Rates Modal */}
      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onSave={handleSaveSettings}
        onClose={() => setSettingsOpen(false)}
      />

      {/* Subtle Toast */}
      {toast && (
        <div className="no-print fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-stone-700 bg-stone-900 px-4 py-2.5 text-xs font-medium text-amber-100 shadow-xl">
          {toast}
        </div>
      )}
    </>
  );
}
