import React, { useState } from 'react';
import { Check, Settings, X } from 'lucide-react';
import { ShopSettings } from '../types';
import { FormattedNumberInput } from './FormattedNumberInput';

interface SettingsModalProps {
  open: boolean;
  settings: ShopSettings;
  onSave: (next: ShopSettings, applyToCurrent: boolean) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  settings,
  onSave,
  onClose,
}) => {
  const [draft, setDraft] = useState<ShopSettings>(settings);
  const [applyToCurrent, setApplyToCurrent] = useState(true);

  if (!open) return null;

  const update = <K extends keyof ShopSettings>(key: K, value: ShopSettings[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-stone-950/45 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-lg rounded-2xl border border-stone-200 bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-stone-200 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
              <Settings className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-stone-900">
                Shop Profile &amp; Daily Default Rates
              </h2>
              <p className="text-xs text-stone-500">
                Saved offline — pre-fills automatically on every new estimate
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-900"
            aria-label="Close settings"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[75vh] overflow-y-auto p-6 space-y-5">
          {/* Shop Identity */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Shop Header &amp; Print Details
            </h3>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Business / Shop Name
              </label>
              <input
                type="text"
                value={draft.shopName}
                onChange={(e) => update('shopName', e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm text-stone-900 outline-none focus:border-amber-700 focus:ring-2 focus:ring-amber-700/15"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Subtitle / Tagline
              </label>
              <input
                type="text"
                value={draft.shopSubtitle}
                onChange={(e) => update('shopSubtitle', e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm text-stone-900 outline-none focus:border-amber-700 focus:ring-2 focus:ring-amber-700/15"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Phone (Optional)
                </label>
                <input
                  type="text"
                  value={draft.shopPhone}
                  onChange={(e) => update('shopPhone', e.target.value)}
                  placeholder="+94 77 ..."
                  className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm text-stone-900 outline-none focus:border-amber-700 focus:ring-2 focus:ring-amber-700/15"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Address (Optional)
                </label>
                <input
                  type="text"
                  value={draft.shopAddress}
                  onChange={(e) => update('shopAddress', e.target.value)}
                  placeholder="Colombo / Galle..."
                  className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm text-stone-900 outline-none focus:border-amber-700 focus:ring-2 focus:ring-amber-700/15"
                />
              </div>
            </div>
          </div>

          <hr className="border-stone-200" />

          {/* Default Metal Rates */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Today&apos;s Default Metal Rates (Rs.)
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  24K Gold (8g / Sovereign)
                </label>
                <FormattedNumberInput
                  value={draft.defaultGoldPrice8g}
                  onChange={(v) => update('defaultGoldPrice8g', v)}
                  suffix="Rs."
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Silver (per gram)
                </label>
                <FormattedNumberInput
                  value={draft.defaultSilverRate}
                  onChange={(v) => update('defaultSilverRate', v)}
                  suffix="Rs."
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Copper (per gram)
                </label>
                <FormattedNumberInput
                  value={draft.defaultCopperRate}
                  onChange={(v) => update('defaultCopperRate', v)}
                  suffix="Rs."
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Alloy (per gram)
                </label>
                <FormattedNumberInput
                  value={draft.defaultAlloyRate}
                  onChange={(v) => update('defaultAlloyRate', v)}
                  suffix="Rs."
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Palladium (per gram)
                </label>
                <FormattedNumberInput
                  value={draft.defaultPalladiumRate}
                  onChange={(v) => update('defaultPalladiumRate', v)}
                  suffix="Rs."
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">
                    Wastage
                  </label>
                  <FormattedNumberInput
                    value={draft.defaultWastagePercent}
                    onChange={(v) => update('defaultWastagePercent', v)}
                    suffix="%"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">
                    Profit
                  </label>
                  <FormattedNumberInput
                    value={draft.defaultProfitPercent}
                    onChange={(v) => update('defaultProfitPercent', v)}
                    suffix="%"
                  />
                </div>
              </div>
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2.5 text-xs text-stone-700">
            <input
              type="checkbox"
              checked={applyToCurrent}
              onChange={(e) => setApplyToCurrent(e.target.checked)}
              className="h-4 w-4 rounded border-stone-300 accent-amber-700"
            />
            <span>
              Also update metal rates in the currently open costing sheet
            </span>
          </label>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-stone-200 bg-stone-50 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-stone-300 bg-white px-4 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onSave(draft, applyToCurrent);
              onClose();
            }}
            className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-medium text-white hover:bg-stone-800"
          >
            <Check className="h-3.5 w-3.5" />
            Save Defaults
          </button>
        </div>
      </div>
    </div>
  );
};
