const SUPABASE_URL = 'https://eursuqfgndoumibnxeuf.supabase.co';
const SUPABASE_KEY = 'sb_publishable_scETLGRr5fiN00sWnyQOcg_MDnnexNS';

const BASE_HEADERS = {
  apikey: SUPABASE_KEY,
  Authorization: `Bearer ${SUPABASE_KEY}`,
  'Content-Type': 'application/json',
};

async function sbFetch(path, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        ...BASE_HEADERS,
        ...(options.headers || {}),
      },
    });
    if (!res.ok) {
      const msg = await res.text().catch(() => res.statusText);
      throw new Error(`Supabase ${res.status}: ${msg}`);
    }
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  } finally {
    clearTimeout(timer);
  }
}

export function recordToRow(record) {
  const s = record.state || {};
  const c = record.calculations || {};
  return {
    id: record.id,
    bill_number: record.billNumber || s.billNumber || 'A 0000000',
    mode: record.mode || 'gold',
    title: record.title || '',
    article_type: s.articleType || '',
    gem_type: s.gemType || '',
    description: s.description || '',
    pieces: Number(record.pieces ?? s.pieces) || 1,
    total_weight_g: Number(s.totalWeight) || 0,
    net_weight_g: Number(c.netWeight) || 0,
    gross_weight_g: Number(c.grossWeight) || 0,
    total_cost: Number(record.totalCost ?? c.totalCost) || 0,
    cost_per_article: Number(record.costPerArticle ?? c.costPerArticle) || 0,
    profit_percent: Number(s.profitPercent) || 0,
    profit_amount: Number(c.profitAmount) || 0,
    total_with_profit: Number(c.totalWithProfit) || 0,
    cost_per_article_with_profit:
      Number(record.costPerArticleWithProfit ?? c.costPerArticleWithProfit) || 0,
    image_data_url: s.imageDataUrl || null,
    state: s,
    calculations: c,
    saved_at: record.savedAt || new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

export function rowToRecord(row) {
  return {
    id: row.id,
    savedAt: row.saved_at,
    mode: row.mode,
    billNumber: row.bill_number,
    title: row.title,
    pieces: String(row.pieces ?? 1),
    totalCost: Number(row.total_cost) || 0,
    costPerArticle: Number(row.cost_per_article) || 0,
    costPerArticleWithProfit: Number(row.cost_per_article_with_profit) || 0,
    state: {
      ...(row.state || {}),
      billNumber: row.bill_number,
      imageDataUrl: row.image_data_url ?? row.state?.imageDataUrl ?? null,
    },
    calculations: row.calculations || {},
  };
}

export async function fetchCostingsFromSupabase() {
  const rows = await sbFetch('costings?select=*&order=saved_at.desc&limit=500');
  return Array.isArray(rows) ? rows.map(rowToRecord) : [];
}

export async function upsertCostingToSupabase(record) {
  const row = recordToRow(record);
  await sbFetch('costings?on_conflict=id', {
    method: 'POST',
    headers: {
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify(row),
  });
  return true;
}

export async function upsertManyCostingsToSupabase(records) {
  if (!records || !records.length) return true;
  const rows = records.map(recordToRow);
  await sbFetch('costings?on_conflict=id', {
    method: 'POST',
    headers: {
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify(rows),
  });
  return true;
}

export async function deleteCostingFromSupabase(id) {
  await sbFetch(`costings?id=eq.${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  return true;
}

export async function clearAllCostingsInSupabase() {
  await Promise.all([
    sbFetch('costings?id=neq.__none__', { method: 'DELETE' }),
    sbFetch('costing_drafts?mode=in.(gold,silver)', { method: 'DELETE' }),
    sbFetch('costing_config?on_conflict=key', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({
        key: 'bill_sequence',
        value: { next_seq: 0 },
        updated_at: new Date().toISOString(),
      }),
    }),
  ]);
  return true;
}

export async function upsertBillSequenceToSupabase(nextSeq) {
  await sbFetch('costing_config?on_conflict=key', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({
      key: 'bill_sequence',
      value: { next_seq: Math.max(0, Math.floor(Number(nextSeq) || 0)) },
      updated_at: new Date().toISOString(),
    }),
  });
}

export async function fetchBillSequenceFromSupabase() {
  const rows = await sbFetch('costing_config?key=eq.bill_sequence&select=value');
  if (Array.isArray(rows) && rows[0]?.value?.next_seq !== undefined) {
    return Number(rows[0].value.next_seq) || 0;
  }
  return 0;
}

export async function upsertDraftToSupabase(mode, state) {
  await sbFetch('costing_drafts?on_conflict=mode', {
    method: 'POST',
    headers: {
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify({
      mode,
      state,
      updated_at: new Date().toISOString(),
    }),
  });
}

export async function fetchDraftsFromSupabase() {
  const rows = await sbFetch('costing_drafts?select=mode,state,updated_at');
  const map = {};
  if (Array.isArray(rows)) {
    for (const r of rows) {
      if (r.mode && r.state) map[r.mode] = r.state;
    }
  }
  return map;
}
