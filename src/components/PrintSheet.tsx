import React from 'react';
import { CostingInput, CostingResult, ShopSettings } from '../types';
import { formatCurrency, formatDateTime, formatInteger, formatWeight } from '../utils/format';

interface PrintSheetProps {
  input: CostingInput;
  result: CostingResult;
  settings: ShopSettings;
}

/**
 * Clean, executive A4 printable Costing Report.
 * Replaces the legacy app's UI screenshot print with a structured workshop costing document.
 */
export const PrintSheet: React.FC<PrintSheetProps> = ({ input, result, settings }) => {
  const isGold = input.mode === 'gold';

  return (
    <div className="print-only bg-white text-stone-900 p-2">
      {/* Header */}
      <div className="flex items-start justify-between border-b-2 border-stone-900 pb-4 mb-5">
        <div>
          <h1 className="font-brand text-2xl font-bold tracking-tight text-stone-900">
            {settings.shopName}
          </h1>
          {settings.shopSubtitle && (
            <p className="text-xs text-stone-600 mt-0.5">{settings.shopSubtitle}</p>
          )}
          {(settings.shopAddress || settings.shopPhone) && (
            <p className="text-xs text-stone-500 mt-1">
              {[settings.shopAddress, settings.shopPhone].filter(Boolean).join(' • ')}
            </p>
          )}
        </div>
        <div className="text-right">
          <div className="inline-block rounded border border-amber-700 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-amber-900">
            {isGold ? 'Gold' : 'Silver'} Jewellery Costing Sheet
          </div>
          <p className="font-mono text-xs font-semibold text-stone-800 mt-1.5">
            Ref: {input.referenceNo}
          </p>
          <p className="text-[11px] text-stone-500">
            Date: {formatDateTime(new Date().toISOString())}
          </p>
        </div>
      </div>

      {/* Article Overview + Optional Photo */}
      <div className="grid grid-cols-12 gap-4 mb-5 rounded-lg border border-stone-300 p-3.5 bg-stone-50/50">
        <div className={input.articlePhoto ? 'col-span-9' : 'col-span-12'}>
          <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs">
            <div>
              <span className="text-stone-500">Article Type:</span>{' '}
              <strong className="text-stone-900">{input.articleType || '—'}</strong>
            </div>
            <div>
              <span className="text-stone-500">Gem Type:</span>{' '}
              <strong className="text-stone-900">{input.gemType || '—'}</strong>
            </div>
            <div className="col-span-2">
              <span className="text-stone-500">Description:</span>{' '}
              <strong className="text-stone-900">{input.description || '—'}</strong>
            </div>
            <div>
              <span className="text-stone-500">Metal:</span>{' '}
              <strong className="text-stone-900">
                {isGold
                  ? `${input.goldType} (${input.karat} Kt)`
                  : `Silver (${input.silverPurityPercent}% Purity)`}
              </strong>
            </div>
            <div>
              <span className="text-stone-500">Quantity (Lot):</span>{' '}
              <strong className="text-stone-900">
                {formatInteger(input.numberOfArticles)} Article(s)
              </strong>
            </div>
          </div>
        </div>
        {input.articlePhoto && (
          <div className="col-span-3 flex items-center justify-end">
            <img
              src={input.articlePhoto}
              alt="Article design"
              className="max-h-24 max-w-full rounded border border-stone-300 object-contain bg-white p-0.5"
            />
          </div>
        )}
      </div>

      {/* Two-Column Technical Details: Metal Mix & Weights */}
      <div className="grid grid-cols-2 gap-4 mb-5">
        {/* Metal & Alloy Mix */}
        <div className="rounded-lg border border-stone-300 p-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-stone-700 border-b border-stone-200 pb-1.5 mb-2.5">
            {isGold ? 'Gold & Alloy Mixing (Per 8g 24K)' : 'Silver & Alloy Mixing (Per 10g)'}
          </h2>
          <table className="w-full text-xs tabular-nums">
            <tbody className="divide-y divide-stone-100">
              {isGold ? (
                <>
                  <tr>
                    <td className="py-1 text-stone-600">24K Gold (8 g / Sovereign)</td>
                    <td className="py-1 text-right font-mono font-semibold">
                      Rs. {formatCurrency(input.goldPrice8g)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 text-stone-600">Target Karat / Add Metal</td>
                    <td className="py-1 text-right font-mono">
                      {input.karat} Kt &nbsp;/&nbsp; {formatWeight(result.addMetalGrams)} g
                    </td>
                  </tr>
                </>
              ) : (
                <>
                  <tr>
                    <td className="py-1 text-stone-600">Pure Silver Rate (Per g)</td>
                    <td className="py-1 text-right font-mono font-semibold">
                      Rs. {formatCurrency(input.silverPureRatePerGram)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 text-stone-600">Target Purity / Add Metal</td>
                    <td className="py-1 text-right font-mono">
                      {input.silverPurityPercent}% &nbsp;/&nbsp; {formatWeight(result.addMetalGrams)} g
                    </td>
                  </tr>
                </>
              )}
              {isGold && input.silver.weight > 0 && (
                <tr>
                  <td className="py-1 text-stone-600">
                    Silver ({formatWeight(input.silver.weight)} g × Rs. {formatInteger(input.silver.rate)})
                  </td>
                  <td className="py-1 text-right font-mono">
                    Rs. {formatCurrency(result.silverAmount)}
                  </td>
                </tr>
              )}
              {input.copper.weight > 0 && (
                <tr>
                  <td className="py-1 text-stone-600">
                    Copper ({formatWeight(input.copper.weight)} g × Rs. {formatInteger(input.copper.rate)})
                  </td>
                  <td className="py-1 text-right font-mono">
                    Rs. {formatCurrency(result.copperAmount)}
                  </td>
                </tr>
              )}
              {input.alloy.weight > 0 && (
                <tr>
                  <td className="py-1 text-stone-600">
                    Alloy ({formatWeight(input.alloy.weight)} g × Rs. {formatInteger(input.alloy.rate)})
                  </td>
                  <td className="py-1 text-right font-mono">
                    Rs. {formatCurrency(result.alloyAmount)}
                  </td>
                </tr>
              )}
              {input.palladium.weight > 0 && (
                <tr>
                  <td className="py-1 text-stone-600">
                    Palladium ({formatWeight(input.palladium.weight)} g × Rs. {formatInteger(input.palladium.rate)})
                  </td>
                  <td className="py-1 text-right font-mono">
                    Rs. {formatCurrency(result.palladiumAmount)}
                  </td>
                </tr>
              )}
              <tr className="border-t border-stone-300 bg-stone-50 font-semibold">
                <td className="py-1.5 text-stone-900">Effective Per Gram Rate</td>
                <td className="py-1.5 text-right font-mono text-stone-900">
                  Rs. {formatCurrency(result.perGramRate)}
                </td>
              </tr>
              <tr className="font-semibold">
                <td className="py-1 text-stone-700">Effective Sovereign Rate (8 g)</td>
                <td className="py-1 text-right font-mono text-stone-800">
                  Rs. {formatCurrency(result.sovereignRate)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Weight Details */}
        <div className="rounded-lg border border-stone-300 p-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-stone-700 border-b border-stone-200 pb-1.5 mb-2.5">
            Weight &amp; Wastage Summary
          </h2>
          <table className="w-full text-xs tabular-nums">
            <tbody className="divide-y divide-stone-100">
              <tr>
                <td className="py-1 text-stone-600">Total Lot Weight</td>
                <td className="py-1 text-right font-mono font-medium">
                  {formatWeight(input.totalWeightGrams)} g
                </td>
              </tr>
              <tr>
                <td className="py-1 text-stone-600">
                  Gems Weight ({formatWeight(result.effectiveGemsCarats)} Ct.)
                </td>
                <td className="py-1 text-right font-mono">
                  − {formatWeight(result.gemsWeightGrams)} g
                </td>
              </tr>
              <tr>
                <td className="py-1 text-stone-600">Net {isGold ? 'Gold' : 'Silver'} Weight</td>
                <td className="py-1 text-right font-mono font-semibold">
                  {formatWeight(result.netGoldWeight)} g
                </td>
              </tr>
              <tr>
                <td className="py-1 text-stone-600">
                  Wastage ({input.wastagePercent}%)
                  {!input.includeWastageInGoldValue && ' (excluded)'}
                </td>
                <td className="py-1 text-right font-mono">
                  {formatWeight(result.wastageGrams)} g
                </td>
              </tr>
              {input.otherWastageGrams > 0 && (
                <tr>
                  <td className="py-1 text-stone-600">Other Wastage</td>
                  <td className="py-1 text-right font-mono">
                    {formatWeight(input.otherWastageGrams)} g
                  </td>
                </tr>
              )}
              <tr className="border-t border-stone-300 bg-stone-50 font-semibold">
                <td className="py-1.5 text-stone-900">Gross Metal Weight Billed</td>
                <td className="py-1.5 text-right font-mono text-stone-900">
                  {formatWeight(result.grossWeight)} g
                </td>
              </tr>
              <tr>
                <td className="py-1 text-stone-600">Avg. Net Metal / Article</td>
                <td className="py-1 text-right font-mono font-medium">
                  {formatWeight(result.averageWeightPerArticle)} g
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Cost Breakdown Table */}
      <div className="rounded-lg border border-stone-300 overflow-hidden mb-5">
        <table className="w-full text-xs tabular-nums">
          <thead className="bg-stone-900 text-white">
            <tr>
              <th className="py-2 px-3 text-left font-semibold">Cost Component</th>
              <th className="py-2 px-3 text-left font-semibold">Calculation / Notes</th>
              <th className="py-2 px-3 text-right font-semibold">Lot Total (Rs.)</th>
              <th className="py-2 px-3 text-right font-semibold">
                Each ({formatInteger(input.numberOfArticles)}) (Rs.)
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-200">
            <tr>
              <td className="py-2 px-3 font-medium text-stone-900">
                {isGold ? 'Gold Value' : 'Silver Value'}
              </td>
              <td className="py-2 px-3 text-stone-600 font-mono">
                {formatWeight(result.grossWeight)} g × Rs. {formatInteger(result.perGramRate)}/g
              </td>
              <td className="py-2 px-3 text-right font-mono font-medium">
                {formatCurrency(result.metalValueTotal)}
              </td>
              <td className="py-2 px-3 text-right font-mono text-stone-700">
                {formatCurrency(result.metalValueEach)}
              </td>
            </tr>

            {input.gemRows.map((gem, idx) => {
              const r = result.gemRowResults[idx];
              if (!r || (r.total === 0 && gem.weightCarats === 0)) return null;
              return (
                <tr key={gem.id}>
                  <td className="py-2 px-3 font-medium text-stone-900">
                    {gem.name || `Gem #${idx + 1}`}
                  </td>
                  <td className="py-2 px-3 text-stone-600 font-mono">
                    {formatWeight(gem.weightCarats)} Ct. × Rs. {formatInteger(gem.ratePerCarat)}/Ct.
                  </td>
                  <td className="py-2 px-3 text-right font-mono font-medium">
                    {formatCurrency(r.total)}
                  </td>
                  <td className="py-2 px-3 text-right font-mono text-stone-700">
                    {formatCurrency(r.each)}
                  </td>
                </tr>
              );
            })}

            {input.labourCharges > 0 && (
              <tr>
                <td className="py-2 px-3 font-medium text-stone-900">Labour Charges</td>
                <td className="py-2 px-3 text-stone-500">Goldsmith / Workshop making</td>
                <td className="py-2 px-3 text-right font-mono font-medium">
                  {formatCurrency(input.labourCharges)}
                </td>
                <td className="py-2 px-3 text-right font-mono text-stone-700">
                  {formatCurrency(result.labourEach)}
                </td>
              </tr>
            )}
            {input.stoneSettings > 0 && (
              <tr>
                <td className="py-2 px-3 font-medium text-stone-900">Stone Settings</td>
                <td className="py-2 px-3 text-stone-500">Gem setting &amp; mounting</td>
                <td className="py-2 px-3 text-right font-mono font-medium">
                  {formatCurrency(input.stoneSettings)}
                </td>
                <td className="py-2 px-3 text-right font-mono text-stone-700">
                  {formatCurrency(result.stoneSettingsEach)}
                </td>
              </tr>
            )}
            {input.platingCharges > 0 && (
              <tr>
                <td className="py-2 px-3 font-medium text-stone-900">Plating Charges</td>
                <td className="py-2 px-3 text-stone-500">Rhodium / Gold plating</td>
                <td className="py-2 px-3 text-right font-mono font-medium">
                  {formatCurrency(input.platingCharges)}
                </td>
                <td className="py-2 px-3 text-right font-mono text-stone-700">
                  {formatCurrency(result.platingEach)}
                </td>
              </tr>
            )}
            {input.testingCharges > 0 && (
              <tr>
                <td className="py-2 px-3 font-medium text-stone-900">Testing Charges</td>
                <td className="py-2 px-3 text-stone-500">Assay / Certification</td>
                <td className="py-2 px-3 text-right font-mono font-medium">
                  {formatCurrency(input.testingCharges)}
                </td>
                <td className="py-2 px-3 text-right font-mono text-stone-700">
                  {formatCurrency(result.testingEach)}
                </td>
              </tr>
            )}
            {input.otherCharges > 0 && (
              <tr>
                <td className="py-2 px-3 font-medium text-stone-900">Other Charges</td>
                <td className="py-2 px-3 text-stone-500">Transport / Miscellaneous</td>
                <td className="py-2 px-3 text-right font-mono font-medium">
                  {formatCurrency(input.otherCharges)}
                </td>
                <td className="py-2 px-3 text-right font-mono text-stone-700">
                  {formatCurrency(result.otherChargesEach)}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Final Pricing Summary Boxes */}
      <div className="grid grid-cols-2 gap-4 mb-5">
        <div className="rounded-lg border border-stone-300 p-3.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-stone-600 mb-2">
            Lot Total ({formatInteger(input.numberOfArticles)} Articles)
          </h3>
          <div className="space-y-1.5 text-xs tabular-nums">
            <div className="flex justify-between">
              <span className="text-stone-600">Cost of Articles</span>
              <span className="font-mono font-semibold">
                Rs. {formatCurrency(result.totalCostOfArticles)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-600">Profit ({input.profitPercent}%)</span>
              <span className="font-mono font-semibold text-emerald-800">
                Rs. {formatCurrency(result.profitAmount)}
              </span>
            </div>
            <div className="flex justify-between border-t border-stone-300 pt-2 text-sm font-bold text-stone-900">
              <span>Total with Profit</span>
              <span className="font-mono">Rs. {formatCurrency(result.costWithProfit)}</span>
            </div>
          </div>
        </div>

        <div className="rounded-lg border-2 border-stone-900 bg-stone-50 p-3.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-stone-700 mb-2">
            Each Article Pricing
          </h3>
          <div className="space-y-1.5 text-xs tabular-nums">
            <div className="flex justify-between">
              <span className="text-stone-600">Article Cost (Break-even Min)</span>
              <span className="font-mono font-semibold text-stone-900">
                Rs. {formatCurrency(result.eachArticleCost)}
              </span>
            </div>
            <div className="flex justify-between border-t border-stone-300 pt-2 text-base font-bold text-amber-900">
              <span>Selling Price (w/ Profit)</span>
              <span className="font-mono">
                Rs. {formatCurrency(result.eachArticleCostWithProfit)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Notes & Signature */}
      {input.notes && (
        <div className="mb-6 rounded border border-stone-200 p-2.5 text-xs text-stone-700">
          <strong className="text-stone-900">Notes:</strong> {input.notes}
        </div>
      )}

      <div className="mt-8 grid grid-cols-2 gap-12 pt-4 text-xs text-stone-500">
        <div className="border-t border-stone-400 pt-1.5">Prepared By / Signature</div>
        <div className="border-t border-stone-400 pt-1.5 text-right">
          Approved By / Management
        </div>
      </div>
    </div>
  );
};
