import { API_BASE } from '../apiConfig.js';
import { churchData } from '../data/churchData.js';

let cachedRecords = null;
let inflightPromise = null;

if (typeof window !== 'undefined') {
  window.addEventListener('leadershipUpdated', () => {
    cachedRecords = null;
    inflightPromise = null;
  });
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function slugifyLeaderName(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function stripHtmlToText(input, { stripSectionHeading = false } = {}) {
  let text = String(input || '');
  if (stripSectionHeading) {
    text = text.replace(/^\s*<strong[^>]*>.*?<\/strong>\s*(?:<br\s*\/?>)?/is, '');
  }
  return text
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/p>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractShortIntro(bio, curatedIntro = '') {
  if (curatedIntro) return curatedIntro;

  const blocks = String(bio || '').split(/\n\s*\n/);
  for (const block of blocks) {
    const clean = stripHtmlToText(block, { stripSectionHeading: true });
    if (clean) {
      if (clean.length <= 160) return clean;
      const truncated = clean.slice(0, 160).replace(/\s+\S*$/, '').trim();
      return `${truncated || clean.slice(0, 160).trim()}…`;
    }
  }
  return '';
}

function sanitizeBioParagraph(paragraph) {
  const safeTagPattern = /<\/?(?:strong|b|em|i|br)(?:\s+style="[^"]*")?\s*\/?>/gi;
  let result = '';
  let lastIndex = 0;

  for (const match of paragraph.matchAll(safeTagPattern)) {
    const index = match.index ?? 0;
    if (index > lastIndex) {
      result += escapeHtml(paragraph.slice(lastIndex, index));
    }

    const tag = match[0];
    const hasUnsafeAttr = /\bon\w+\s*=|javascript:|expression\s*\(|url\s*\(/i.test(tag);
    result += hasUnsafeAttr ? escapeHtml(tag) : tag;
    lastIndex = index + tag.length;
  }

  if (lastIndex < paragraph.length) {
    result += escapeHtml(paragraph.slice(lastIndex));
  }

  return result.replace(/\n/g, '<br>');
}

export function formatPastorBioHtml(bio) {
  const trimmed = String(bio || '').trim();
  if (!trimmed) return '';

  return trimmed
    .split(/\n\s*\n/)
    .map(p => p.trim())
    .filter(Boolean)
    .map(p => `<p>${sanitizeBioParagraph(p)}</p>`)
    .join('');
}

export function normalizePastoralLeader(record = {}) {
  const image = record.image_url || record.image || '';
  const nameLower = String(record.name || '').trim().toLowerCase();

  const defaultMatch = churchData.pastoralTeam.find(item =>
    (image && item.image === image) ||
    (nameLower && item.name.toLowerCase() === nameLower)
  );

  const imagePosition = defaultMatch?.imagePosition || record.imagePosition || '';

  const defaultBioText = defaultMatch ? stripHtmlToText(defaultMatch.bio) : '';
  const recordBioText = stripHtmlToText(record.bio);
  const bioMatchesDefault = Boolean(
    defaultMatch &&
    defaultBioText &&
    recordBioText.startsWith(defaultBioText)
  );

  const curatedIntro = record.shortIntro || (bioMatchesDefault ? defaultMatch.shortIntro : '');
  const shortIntro = extractShortIntro(record.bio, curatedIntro);

  const roleParts = String(record.role || '')
    .split('/')
    .map(part => part.trim())
    .filter(Boolean);
  const role = roleParts[0] || '';
  const secondaryRole = record.secondaryRole || roleParts.slice(1).join(' / ') || '';

  const slug = slugifyLeaderName(record.name) || String(record.id || '');
  const id = defaultMatch?.id || slug;
  const aliases = Array.from(new Set([
    slug,
    defaultMatch?.id,
    record.id != null ? String(record.id) : null
  ].filter(Boolean)));

  return {
    id,
    dbId: record.id ?? null,
    aliases,
    name: String(record.name || '').trim(),
    role,
    secondaryRole,
    image,
    imagePosition,
    shortIntro,
    bio: String(record.bio || '')
  };
}

export async function fetchLeadershipRecords({ force = false } = {}) {
  if (!force && Array.isArray(cachedRecords)) {
    return cachedRecords;
  }

  if (!force && inflightPromise) {
    return inflightPromise;
  }

  inflightPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE}/leadership`, { cache: 'no-store' });
      if (!res.ok) return null;
      const data = await res.json();
      if (!Array.isArray(data)) return null;
      cachedRecords = data;
      return cachedRecords;
    } catch {
      return null;
    } finally {
      inflightPromise = null;
    }
  })();

  return inflightPromise;
}

export async function fetchActivePastoralTeam({ force = false } = {}) {
  const records = await fetchLeadershipRecords({ force });

  if (Array.isArray(records)) {
    return records
      .filter(r => r.category === 'pastoral' && r.is_active !== false)
      .sort((a, b) => (a.order_index ?? 99) - (b.order_index ?? 99))
      .map(normalizePastoralLeader);
  }

  return churchData.pastoralTeam.map(normalizePastoralLeader);
}

export function findPastorByParam(pastors, param) {
  if (!Array.isArray(pastors) || !param) return null;
  return pastors.find(p => p.id === param || (Array.isArray(p.aliases) && p.aliases.includes(param))) || null;
}
