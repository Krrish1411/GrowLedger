import { formatDateISO } from '../utils/dates';

export type AmountOperator = '>' | '>=' | '<' | '<=';

export interface AmountPredicate {
  op: AmountOperator;
  value: number;
}

export interface DateRangePredicate {
  label: string;
  start: string;
  end: string;
}

export interface ParsedSmartSearch {
  raw: string;
  amountFilters: AmountPredicate[];
  dateFilter: DateRangePredicate | null;
  keywords: string[];
}

export interface SmartSearchCandidate {
  date: string;
  amount: number;
  title: string;
  subtitle?: string;
  note?: string;
  contactName?: string;
  categoryName?: string;
  accountName?: string;
  toAccountName?: string;
  assetName?: string;
  liabilityName?: string;
  splitCategoryNames?: string[];
  splitNotes?: string[];
}

function addDays(base: Date, delta: number): Date {
  const next = new Date(base.getFullYear(), base.getMonth(), base.getDate() + delta);
  return next;
}

function buildDatePhraseRanges(now: Date): Array<{ phrase: string; start: string; end: string }> {
  const today = formatDateISO(now);
  const yesterday = formatDateISO(addDays(now, -1));

  const dayOfWeek = now.getDay();
  const diffToMonday = (dayOfWeek === 0 ? -6 : 1) - dayOfWeek;
  const thisWeekMonday = addDays(now, diffToMonday);
  const thisWeekSunday = addDays(thisWeekMonday, 6);
  const lastWeekMonday = addDays(thisWeekMonday, -7);
  const lastWeekSunday = addDays(thisWeekMonday, -1);

  const firstDayThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastDayThisMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const firstDayLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastDayLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

  return [
    {
      phrase: 'this week',
      start: formatDateISO(thisWeekMonday),
      end: formatDateISO(thisWeekSunday),
    },
    {
      phrase: 'last week',
      start: formatDateISO(lastWeekMonday),
      end: formatDateISO(lastWeekSunday),
    },
    {
      phrase: 'this month',
      start: formatDateISO(firstDayThisMonth),
      end: formatDateISO(lastDayThisMonth),
    },
    {
      phrase: 'last month',
      start: formatDateISO(firstDayLastMonth),
      end: formatDateISO(lastDayLastMonth),
    },
    {
      phrase: 'yesterday',
      start: yesterday,
      end: yesterday,
    },
    {
      phrase: 'today',
      start: today,
      end: today,
    },
  ];
}

/**
 * Parses natural entry search queries such as:
 *   ">500 food"
 *   ">=1000 <5000 hdfc this month"
 *   "last week groceries"
 */
export function parseSmartSearch(query: string, now: Date = new Date()): ParsedSmartSearch {
  const raw = (query || '').trim();
  if (!raw) {
    return { raw: '', amountFilters: [], dateFilter: null, keywords: [] };
  }

  let remainder = raw;
  const amountFilters: AmountPredicate[] = [];
  let dateFilter: DateRangePredicate | null = null;

  // 1. Extract relative date phrases (longest phrases checked first)
  const phrases = buildDatePhraseRanges(now);
  for (const p of phrases) {
    const escaped = p.phrase.replace(/\s+/g, '\\s+');
    const regex = new RegExp(`(?:^|\\s)${escaped}(?=\\s|$)`, 'i');
    if (regex.test(remainder)) {
      dateFilter = {
        label: p.phrase,
        start: p.start,
        end: p.end,
      };
      remainder = remainder.replace(new RegExp(`(?:^|\\s)${escaped}(?=\\s|$)`, 'gi'), ' ');
      break;
    }
  }

  // 2. Extract amount operators (>, >=, <, <=), supporting commas and optional k/l suffix
  const amountRegex = /(?:^|\s)(>=|<=|>|<)\s*[₹$€]?\s*([\d,]+(?:\.\d+)?)(k|l)?(?=\s|$)/gi;
  remainder = remainder.replace(amountRegex, (_full, op: string, numStr: string, suffix?: string) => {
    const numeric = Number(numStr.replace(/,/g, ''));
    if (Number.isFinite(numeric)) {
      const mult =
        suffix?.toLowerCase() === 'k'
          ? 1_000
          : suffix?.toLowerCase() === 'l'
          ? 100_000
          : 1;
      amountFilters.push({
        op: op as AmountOperator,
        value: numeric * mult,
      });
    }
    return ' ';
  });

  // 3. Remaining words become AND keywords
  const keywords = remainder
    .toLowerCase()
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);

  return {
    raw,
    amountFilters,
    dateFilter,
    keywords,
  };
}

export function matchesSmartSearch(
  candidate: SmartSearchCandidate,
  parsed: ParsedSmartSearch
): boolean {
  if (!parsed.raw) return true;

  for (const pred of parsed.amountFilters) {
    if (pred.op === '>' && !(candidate.amount > pred.value)) return false;
    if (pred.op === '>=' && !(candidate.amount >= pred.value)) return false;
    if (pred.op === '<' && !(candidate.amount < pred.value)) return false;
    if (pred.op === '<=' && !(candidate.amount <= pred.value)) return false;
  }

  if (parsed.dateFilter) {
    const txDate = (candidate.date || '').slice(0, 10);
    if (!txDate || txDate < parsed.dateFilter.start || txDate > parsed.dateFilter.end) {
      return false;
    }
  }

  if (parsed.keywords.length > 0) {
    const haystackParts = [
      candidate.title,
      candidate.subtitle,
      candidate.note,
      candidate.contactName,
      candidate.categoryName,
      candidate.accountName,
      candidate.toAccountName,
      candidate.assetName,
      candidate.liabilityName,
      String(candidate.amount),
      ...(candidate.splitCategoryNames || []),
      ...(candidate.splitNotes || []),
    ];
    const haystack = haystackParts
      .filter((v): v is string => Boolean(v))
      .join(' ')
      .toLowerCase();

    for (const kw of parsed.keywords) {
      if (!haystack.includes(kw)) {
        return false;
      }
    }
  }

  return true;
}
