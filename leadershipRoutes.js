import express from 'express';
import { supabase } from './supabaseClient.js';
import { logAudit } from './logAudit.js';
import { requireAuth, requireAdmin } from './authMiddleware.js';
const router = express.Router();

// GET /api/leadership — all leaders ordered by category then order_index
router.get('/', async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 100, 1), 100);
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const { data, error } = await supabase
      .from('leadership')
      .select('*')
      .order('category', { ascending: true })
      .order('order_index', { ascending: true })
      .range(from, to);
    if (error) throw error;
    res.json(data);
  } catch (err) {
    console.error('Error fetching leadership:', err);
    res.status(500).json({ error: 'Failed to fetch leadership' });
  }
});

// GET /api/leadership/:id — single leader by id
router.get('/:id', async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const { data, error } = await supabase
      .from('leadership')
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Leader not found' });
    res.json(data);
  } catch (err) {
    console.error('Error fetching leader:', err);
    res.status(500).json({ error: 'Failed to fetch leader' });
  }
});

// POST /api/leadership — create a new leader
router.post('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, role, category, bio, image_url, order_index, is_active } = req.body;
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanRole = typeof role === 'string' ? role.trim() : '';

    if (!cleanName || !cleanRole) {
      return res.status(400).json({ error: 'Name and role are required' });
    }

    const { data, error } = await supabase
      .from('leadership')
      .insert([{
        name: cleanName,
        role: cleanRole,
        category: category || 'pastoral',
        bio,
        image_url,
        order_index: order_index ?? 99,
        is_active: is_active !== false
      }])
      .select()
      .single();

    if (error) throw error;

    await logAudit({
      action: 'created', entityType: 'leadership', entityId: data.id,
      entityName: data.name, userEmail: req.user.email, ip: req.ip,
      details: { role: data.role }
    });

    res.status(201).json(data);
  } catch (err) {
    console.error('Error creating leader:', err);
    res.status(500).json({ error: 'Failed to create leader' });
  }
});

// PUT /api/leadership/:id — update a leader (supports full or partial updates)
router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const allowedFields = ['name', 'role', 'category', 'bio', 'image_url', 'order_index', 'is_active'];
    const updateData = { updated_at: new Date().toISOString() };

    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        updateData[key] = typeof req.body[key] === 'string' && (key === 'name' || key === 'role')
          ? req.body[key].trim()
          : req.body[key];
      }
    }

    const { data, error } = await supabase
      .from('leadership')
      .update(updateData)
      .eq('id', req.params.id)
      .select();

    if (error) throw error;
    if (!data || data.length === 0) {
      return res.status(404).json({ error: 'Leader not found' });
    }

    const updated = data[0];
    await logAudit({
      action: 'updated', entityType: 'leadership', entityId: req.params.id,
      entityName: updated.name, userEmail: req.user.email, ip: req.ip,
      details: { role: updated.role }
    });

    res.json(updated);
  } catch (err) {
    console.error('Error updating leader:', err);
    res.status(500).json({ error: 'Failed to update leader' });
  }
});

// DELETE /api/leadership/:id — delete a leader
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { data: existing } = await supabase
      .from('leadership')
      .select('name, role')
      .eq('id', req.params.id)
      .maybeSingle();

    const { data, error } = await supabase
      .from('leadership')
      .delete()
      .eq('id', req.params.id)
      .select();

    if (error) throw error;
    if (!data || data.length === 0) {
      return res.status(404).json({ error: 'Leader not found' });
    }

    await logAudit({
      action: 'deleted', entityType: 'leadership', entityId: req.params.id,
      entityName: existing?.name || data[0]?.name || 'Unknown', userEmail: req.user.email, ip: req.ip,
      details: { role: existing?.role || data[0]?.role || null }
    });

    res.json({ success: true });
  } catch (err) {
    console.error('Error deleting leader:', err);
    res.status(500).json({ error: 'Failed to delete leader' });
  }
});

export default router;
