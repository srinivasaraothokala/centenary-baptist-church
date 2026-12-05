import express from 'express';
import crypto from 'crypto';
import { supabase } from './supabaseClient.js';
import { logAudit } from './logAudit.js';
import { requireAuth, requireAdmin } from './authMiddleware.js';

const router = express.Router();

const STORAGE_BUCKET = 'careers-data';
const STORAGE_FILE = 'jobs.json';

class ValidationError extends Error {}

function isMissingTableError(error) {
  if (!error) return false;
  if (error.code === 'PGRST205' || error.code === '42P01') return true;
  const msg = String(error.message || '');
  return /Could not find the table|relation .* does not exist/i.test(msg);
}

function cleanStr(value, maxLen = 500) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/\r\n/g, '\n').trim().slice(0, maxLen);
}

function validateOptionalUrlAndEmail(applyUrl, applyEmail) {
  if (applyUrl) {
    let parsed;
    try {
      parsed = new URL(applyUrl);
    } catch {
      throw new ValidationError('Job Link must be a valid http:// or https:// URL.');
    }
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      throw new ValidationError('Job Link must start with http:// or https://.');
    }
  }
  if (applyEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(applyEmail)) {
    throw new ValidationError('Please provide a valid email address.');
  }
}

function validateDeadline(deadline) {
  if (!deadline) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline)) {
    throw new ValidationError('Last Date to Apply must be a valid YYYY-MM-DD date.');
  }
  const d = new Date(`${deadline}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== deadline) {
    throw new ValidationError('Last Date to Apply must be a valid calendar date.');
  }
  return deadline;
}

function formatAuditName(record) {
  if (!record?.title) return 'Unknown';
  return record.company ? `${record.title} - ${record.company}` : record.title;
}

function buildCreatePayload(body = {}) {
  const title = cleanStr(body.title, 180);
  if (!title) throw new ValidationError('Job Title is required.');

  const company = cleanStr(body.company, 180) || null;
  const category = cleanStr(body.category, 80) || null;
  const job_type = cleanStr(body.job_type, 60) || null;
  const work_mode = cleanStr(body.work_mode, 60) || null;
  const location = cleanStr(body.location, 180) || null;
  const experience = cleanStr(body.experience, 120) || null;
  const salary_range = cleanStr(body.salary_range, 120) || null;
  const skills = cleanStr(body.skills, 500) || null;
  const description = cleanStr(body.description, 5000) || null;
  const referred_by = cleanStr(body.referred_by, 150) || null;
  const contact_info = cleanStr(body.contact_info, 300) || null;
  const apply_url = cleanStr(body.apply_url, 500) || null;
  const apply_email = cleanStr(body.apply_email, 200) || null;
  const apply_phone = cleanStr(body.apply_phone, 40) || null;
  const deadline = validateDeadline(cleanStr(body.deadline, 20));
  const is_active = body.is_active !== false;

  validateOptionalUrlAndEmail(apply_url, apply_email);

  return {
    title,
    company,
    category,
    job_type,
    work_mode,
    location,
    experience,
    salary_range,
    skills,
    description,
    referred_by,
    contact_info,
    apply_url,
    apply_email,
    apply_phone,
    deadline,
    is_active
  };
}

function buildUpdatePayload(body = {}) {
  const allowed = [
    'title', 'company', 'category', 'job_type', 'work_mode', 'location',
    'experience', 'salary_range', 'skills', 'description', 'referred_by',
    'contact_info', 'apply_url', 'apply_email', 'apply_phone', 'deadline', 'is_active'
  ];
  const update = { updated_at: new Date().toISOString() };

  for (const key of allowed) {
    if (body[key] === undefined) continue;
    if (key === 'is_active') {
      update.is_active = Boolean(body.is_active);
    } else if (key === 'deadline') {
      update.deadline = validateDeadline(cleanStr(body.deadline, 20));
    } else if (key === 'description') {
      update.description = cleanStr(body.description, 5000) || null;
    } else if (key === 'title') {
      update.title = cleanStr(body.title, 180);
    } else {
      update[key] = cleanStr(body[key], 500) || null;
    }
  }

  if (update.title !== undefined && !update.title) {
    throw new ValidationError('Job Title cannot be empty.');
  }

  validateOptionalUrlAndEmail(update.apply_url, update.apply_email);

  return update;
}

// ─── Storage Fallback Helpers ─────────────────────────────────────────────────

async function ensureStorageBucket() {
  const { data: bucket } = await supabase.storage.getBucket(STORAGE_BUCKET);
  if (bucket) return;
  const { error } = await supabase.storage.createBucket(STORAGE_BUCKET, { public: false });
  if (error && !/already exists/i.test(String(error.message || ''))) {
    throw error;
  }
}

async function readStorageJobs() {
  await ensureStorageBucket();
  const { data, error } = await supabase.storage.from(STORAGE_BUCKET).download(STORAGE_FILE);
  if (error || !data) return [];
  try {
    const text = await data.text();
    const parsed = JSON.parse(text);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeStorageJobs(jobs) {
  await ensureStorageBucket();
  const payload = Buffer.from(JSON.stringify(jobs, null, 2), 'utf8');
  const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(STORAGE_FILE, payload, {
    contentType: 'application/json',
    upsert: true
  });
  if (error) throw error;
}

async function verifyAdminHeader(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return { status: 401, error: 'Unauthorized: No token provided' };
  const token = authHeader.split(' ')[1];
  if (!token) return { status: 401, error: 'Unauthorized: Invalid token format' };

  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) return { status: 401, error: 'Unauthorized: Invalid token' };

  const role = user.app_metadata?.role || user.user_metadata?.role;
  const isActive = (user.app_metadata?.is_active !== false) && (user.user_metadata?.is_active !== false);
  if (!isActive) return { status: 403, error: 'Forbidden: This admin account is disabled' };
  if (role !== 'admin' && role !== 'super_admin') {
    return { status: 403, error: 'Forbidden: Admin access required' };
  }
  return { user };
}

// ─── Routes ───────────────────────────────────────────────────────────────────

// GET /api/careers — public gets active jobs; ?all=true (with admin token) gets all jobs
router.get('/', async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const includeAll = req.query.all === 'true';

    if (includeAll) {
      const auth = await verifyAdminHeader(req);
      if (auth.error) return res.status(auth.status).json({ error: auth.error });
    }

    let query = supabase
      .from('careers')
      .select('*')
      .order('created_at', { ascending: false });

    if (!includeAll) {
      query = query.eq('is_active', true);
    }

    const { data, error } = await query;
    if (error) {
      if (!isMissingTableError(error)) throw error;
      const jobs = await readStorageJobs();
      const sorted = jobs
        .filter(j => includeAll || j.is_active !== false)
        .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
      return res.json(sorted);
    }

    res.json(data || []);
  } catch (err) {
    console.error('Error fetching careers:', err);
    res.status(500).json({ error: 'Failed to fetch career openings' });
  }
});

// POST /api/careers — create a job opening (Admin only)
router.post('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const payload = buildCreatePayload(req.body);
    const now = new Date().toISOString();
    const newJob = {
      id: crypto.randomUUID(),
      ...payload,
      created_at: now,
      updated_at: now
    };

    const { data, error } = await supabase
      .from('careers')
      .insert([newJob])
      .select()
      .single();

    let created = data;
    if (error) {
      if (!isMissingTableError(error)) throw error;
      const jobs = await readStorageJobs();
      jobs.unshift(newJob);
      await writeStorageJobs(jobs);
      created = newJob;
    }

    await logAudit({
      action: 'created',
      entityType: 'career',
      entityId: created.id,
      entityName: formatAuditName(created),
      userEmail: req.user.email,
      ip: req.ip
    });

    res.status(201).json(created);
  } catch (err) {
    if (err instanceof ValidationError) {
      return res.status(400).json({ error: err.message });
    }
    console.error('Error creating career opening:', err);
    res.status(500).json({ error: 'Failed to create career opening' });
  }
});

// PUT /api/careers/:id — update or toggle a job opening (Admin only)
router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = req.params.id;
    const { data: existingRow, error: fetchErr } = await supabase
      .from('careers')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    let updated;
    if (fetchErr && isMissingTableError(fetchErr)) {
      const jobs = await readStorageJobs();
      const idx = jobs.findIndex(j => String(j.id) === String(id));
      if (idx === -1) return res.status(404).json({ error: 'Job opening not found' });
      const patch = buildUpdatePayload(req.body);
      updated = { ...jobs[idx], ...patch };
      jobs[idx] = updated;
      await writeStorageJobs(jobs);
    } else if (fetchErr) {
      throw fetchErr;
    } else {
      if (!existingRow) return res.status(404).json({ error: 'Job opening not found' });
      const patch = buildUpdatePayload(req.body);
      const { data, error } = await supabase
        .from('careers')
        .update(patch)
        .eq('id', id)
        .select();
      if (error) throw error;
      if (!data || data.length === 0) return res.status(404).json({ error: 'Job opening not found' });
      updated = data[0];
    }

    await logAudit({
      action: 'updated',
      entityType: 'career',
      entityId: id,
      entityName: formatAuditName(updated),
      userEmail: req.user.email,
      ip: req.ip
    });

    res.json(updated);
  } catch (err) {
    if (err instanceof ValidationError) {
      return res.status(400).json({ error: err.message });
    }
    console.error('Error updating career opening:', err);
    res.status(500).json({ error: 'Failed to update career opening' });
  }
});

// DELETE /api/careers/:id — delete a job opening (Admin only)
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = req.params.id;
    let deletedRecord = null;

    const { data, error } = await supabase
      .from('careers')
      .delete()
      .eq('id', id)
      .select();

    if (error) {
      if (!isMissingTableError(error)) throw error;
      const jobs = await readStorageJobs();
      const idx = jobs.findIndex(j => String(j.id) === String(id));
      if (idx === -1) return res.status(404).json({ error: 'Job opening not found' });
      deletedRecord = jobs[idx];
      jobs.splice(idx, 1);
      await writeStorageJobs(jobs);
    } else {
      if (!data || data.length === 0) return res.status(404).json({ error: 'Job opening not found' });
      deletedRecord = data[0];
    }

    await logAudit({
      action: 'deleted',
      entityType: 'career',
      entityId: id,
      entityName: formatAuditName(deletedRecord),
      userEmail: req.user.email,
      ip: req.ip
    });

    res.json({ success: true });
  } catch (err) {
    console.error('Error deleting career opening:', err);
    res.status(500).json({ error: 'Failed to delete career opening' });
  }
});

export default router;
