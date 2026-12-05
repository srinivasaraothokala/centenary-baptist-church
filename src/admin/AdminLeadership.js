import { API_BASE } from '../apiConfig.js';
import { supabaseClient } from '../supabaseFrontendClient.js';
import { AdminLayout } from './AdminLayout.js';
import { escapeHtml } from './html.js';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function stripHtml(value = '') {
  return String(value)
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export class AdminLeadership {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.leaders = [];
    this.editingId = null;
    this.selectedFile = null;
    this._previewObjectUrl = null;
    this.API_URL = `${API_BASE}/leadership`;
    this.UPLOAD_URL = `${API_BASE}/upload`;
    this.filterCategory = 'all';
  }

  async authHeaders(isFormData = false) {
    const { data: { session } } = await supabaseClient.auth.getSession();
    const headers = { Authorization: `Bearer ${session?.access_token}` };
    if (!isFormData) headers['Content-Type'] = 'application/json';
    return headers;
  }

  // ─── Data ─────────────────────────────────────────────────────────────────

  async fetchLeaders() {
    try {
      const res = await fetch(this.API_URL, { cache: 'no-store' });
      if (!res.ok) throw new Error('Failed to fetch');
      this.leaders = await res.json();
      this.renderTable();
      this.updateStats();
    } catch (err) {
      console.error(err);
      this.showToast('Failed to load leadership data.', 'error');
    }
  }

  // ─── Toast ────────────────────────────────────────────────────────────────

  showToast(msg, type = 'success') {
    const toast = document.getElementById('al-toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.className = `al-toast al-toast-${type} show`;
    setTimeout(() => toast.classList.remove('show'), 3200);
  }

  // ─── Stats ────────────────────────────────────────────────────────────────

  updateStats() {
    const total = this.leaders.length;
    const pastoral = this.leaders.filter(l => l.category === 'pastoral').length;
    const exec = this.leaders.filter(l => l.category === 'executive').length;
    const el = id => document.getElementById(id);
    if (el('al-stat-total')) el('al-stat-total').textContent = total;
    if (el('al-stat-pastoral')) el('al-stat-pastoral').textContent = pastoral;
    if (el('al-stat-exec')) el('al-stat-exec').textContent = exec;
  }

  // ─── Image Preview Helper ─────────────────────────────────────────────────

  _revokePreviewObjectUrl() {
    if (this._previewObjectUrl) {
      URL.revokeObjectURL(this._previewObjectUrl);
      this._previewObjectUrl = null;
    }
  }

  _setImagePreview(url = '') {
    const preview = document.getElementById('al-img-preview');
    const clearBtn = document.getElementById('al-clear-img');
    if (!preview) return;

    if (url) {
      preview.innerHTML = `<img src="${escapeHtml(url)}" alt="preview" style="width:90px;height:90px;border-radius:50%;object-fit:cover;border:3px solid #003F3A;">`;
      if (clearBtn) clearBtn.style.display = 'inline-flex';
    } else {
      preview.innerHTML = `
        <div style="width:90px;height:90px;border-radius:50%;background:#f1f5f9;display:flex;align-items:center;justify-content:center;border:3px dashed #cbd5e1;">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="1.5"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>
        </div>`;
      if (clearBtn) clearBtn.style.display = 'none';
    }
  }

  // ─── Modal ────────────────────────────────────────────────────────────────

  openForm(leader = null) {
    this.editingId = leader ? leader.id : null;
    this.selectedFile = null;
    this._revokePreviewObjectUrl();

    const modal = document.getElementById('al-modal');
    const title = document.getElementById('al-modal-title');
    const form = document.getElementById('al-form');
    const fileInput = document.getElementById('al-file-input');
    if (fileInput) fileInput.value = '';

    title.textContent = leader ? 'Edit Leader' : 'Add New Leader';

    form['l-name'].value = leader?.name || '';
    form['l-role'].value = leader?.role || '';
    form['l-category'].value = leader?.category || 'pastoral';
    form['l-bio'].value = leader?.bio || '';
    form['l-order_index'].value = leader?.order_index ?? 99;
    form['l-is_active'].checked = leader ? leader.is_active !== false : true;

    const imgUrlInput = document.getElementById('al-img-url');
    imgUrlInput.value = leader?.image_url || '';
    this._setImagePreview(leader?.image_url || '');

    modal.classList.add('open');
    form['l-name'].focus();
  }

  closeForm() {
    document.getElementById('al-modal')?.classList.remove('open');
    this.editingId = null;
    this.selectedFile = null;
    this._revokePreviewObjectUrl();
    const fileInput = document.getElementById('al-file-input');
    if (fileInput) fileInput.value = '';
  }

  // ─── Media Picker ─────────────────────────────────────────────────────────

  async openMediaPicker() {
    let files = [];
    try {
      const res = await fetch(`${API_BASE}/media`, { headers: await this.authHeaders() });
      if (!res.ok) throw new Error('Failed to load media library');
      files = await res.json();
    } catch {
      this.showToast('Failed to load media library.', 'error');
      return;
    }

    const picker = document.getElementById('al-media-picker');
    const grid = document.getElementById('al-media-grid');

    grid.innerHTML = files.length === 0
      ? `<p style="grid-column:1/-1;text-align:center;color:#94a3b8;padding:40px;">No images uploaded yet. Upload directly above or use the <a href="#/admin/media" style="color:#003F3A;">Media Library</a>.</p>`
      : files.map(f => `
          <div class="al-media-item" data-url="${escapeHtml(f.url)}" title="${escapeHtml(f.name)}">
            <img src="${escapeHtml(f.url)}" alt="${escapeHtml(f.name)}" style="width:100%;height:80px;object-fit:cover;border-radius:8px;">
            <div style="font-size:11px;color:#64748b;margin-top:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(f.name)}</div>
          </div>
        `).join('');

    grid.querySelectorAll('.al-media-item').forEach(item => {
      item.addEventListener('click', () => {
        const url = item.dataset.url;
        this.selectedFile = null;
        this._revokePreviewObjectUrl();
        const fileInput = document.getElementById('al-file-input');
        if (fileInput) fileInput.value = '';
        document.getElementById('al-img-url').value = url;
        this._setImagePreview(url);
        picker.classList.remove('open');
      });
    });

    picker.classList.add('open');
  }

  // ─── Save ─────────────────────────────────────────────────────────────────

  async saveLeader(form) {
    const name = form['l-name'].value.trim();
    const role = form['l-role'].value.trim();
    if (!name || !role) {
      this.showToast('Name and Role are required.', 'error');
      return;
    }

    const saveBtn = document.getElementById('al-form-save');
    const originalLabel = saveBtn?.textContent || 'Save Leader';
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.textContent = 'Saving…';
    }

    try {
      let image_url = document.getElementById('al-img-url').value.trim() || null;

      if (this.selectedFile) {
        const fd = new FormData();
        fd.append('file', this.selectedFile);
        const uploadRes = await fetch(this.UPLOAD_URL, {
          method: 'POST',
          headers: await this.authHeaders(true),
          body: fd
        });
        if (!uploadRes.ok) {
          const errData = await uploadRes.json().catch(() => ({}));
          throw new Error(errData.error || 'Image upload failed');
        }
        const uploadData = await uploadRes.json();
        image_url = uploadData.url || image_url;
      }

      const parsedOrder = parseInt(form['l-order_index'].value, 10);
      const payload = {
        name,
        role,
        category: form['l-category'].value,
        bio: form['l-bio'].value.trim(),
        image_url,
        order_index: Number.isNaN(parsedOrder) ? 99 : parsedOrder,
        is_active: form['l-is_active'].checked
      };

      const url = this.editingId ? `${this.API_URL}/${this.editingId}` : this.API_URL;
      const method = this.editingId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: await this.authHeaders(false),
        body: JSON.stringify(payload)
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Save failed');
      }

      this.showToast(this.editingId ? 'Leader updated!' : 'Leader added!');
      this.closeForm();
      await this.fetchLeaders();
      window.dispatchEvent(new CustomEvent('leadershipUpdated'));
    } catch (err) {
      this.showToast(err.message || 'Failed to save. Try again.', 'error');
    } finally {
      if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.textContent = originalLabel;
      }
    }
  }

  // ─── Toggle Active ────────────────────────────────────────────────────────

  async toggleActive(id, currentActive) {
    try {
      const res = await fetch(`${this.API_URL}/${id}`, {
        method: 'PUT',
        headers: await this.authHeaders(false),
        body: JSON.stringify({ is_active: !currentActive })
      });
      if (!res.ok) throw new Error('Update failed');
      this.showToast(!currentActive ? 'Leader shown on website.' : 'Leader hidden from website.');
      await this.fetchLeaders();
      window.dispatchEvent(new CustomEvent('leadershipUpdated'));
    } catch {
      this.showToast('Failed to update visibility.', 'error');
    }
  }

  // ─── Delete ───────────────────────────────────────────────────────────────

  async deleteLeader(id, name) {
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    try {
      const res = await fetch(`${this.API_URL}/${id}`, {
        method: 'DELETE',
        headers: await this.authHeaders()
      });
      if (!res.ok) throw new Error('Delete failed');
      this.showToast(`"${name}" deleted.`);
      await this.fetchLeaders();
      window.dispatchEvent(new CustomEvent('leadershipUpdated'));
    } catch {
      this.showToast('Failed to delete.', 'error');
    }
  }

  // ─── Table Render ─────────────────────────────────────────────────────────

  renderTable() {
    const tbody = document.getElementById('al-tbody');
    if (!tbody) return;

    const filtered = this.filterCategory === 'all'
      ? this.leaders
      : this.leaders.filter(l => l.category === this.filterCategory);

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:48px;color:#94a3b8;font-size:15px;">No leaders found. Click "Add Leader" to get started.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered.map(l => {
      const safeName = escapeHtml(l.name);
      const safeRole = escapeHtml(l.role);
      const plainBio = stripHtml(l.bio);
      const truncatedBio = plainBio.length > 60 ? `${plainBio.slice(0, 60)}…` : plainBio;
      const isActive = l.is_active !== false;

      const catLabel = l.category === 'pastoral' ? 'Pastoral Team' : 'Executive Committee';
      const catColor = l.category === 'pastoral' ? '#003F3A' : '#7c3aed';
      const catBg = l.category === 'pastoral' ? '#ecfdf5' : '#f5f3ff';

      const avatar = l.image_url
        ? `<img src="${escapeHtml(l.image_url)}" alt="${safeName}" style="width:40px;height:40px;border-radius:50%;object-fit:cover;border:2px solid #e5e7eb;">`
        : `<div style="width:40px;height:40px;border-radius:50%;background:linear-gradient(135deg,#003F3A,#C9A84C);display:flex;align-items:center;justify-content:center;font-size:16px;color:white;font-weight:700;">${escapeHtml(String(l.name || '?').charAt(0))}</div>`;

      return `
        <tr>
          <td style="padding:14px 16px;">
            <div style="display:flex;align-items:center;gap:12px;">
              ${avatar}
              <div>
                <div style="font-weight:600;color:#111827;font-size:14px;">${safeName}</div>
                ${truncatedBio ? `<div style="font-size:12px;color:#6b7280;margin-top:2px;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(truncatedBio)}</div>` : ''}
              </div>
            </div>
          </td>
          <td style="padding:14px 16px;font-size:14px;color:#374151;">${safeRole}</td>
          <td style="padding:14px 16px;">
            <span style="display:inline-flex;padding:3px 10px;border-radius:20px;font-size:12px;font-weight:600;color:${catColor};background:${catBg};">${catLabel}</span>
          </td>
          <td style="padding:14px 16px;font-size:13px;color:#6b7280;">${escapeHtml(l.order_index ?? 99)}</td>
          <td style="padding:14px 16px;">
            <span style="display:inline-flex;padding:3px 10px;border-radius:20px;font-size:12px;font-weight:600;
              color:${isActive ? '#166534' : '#9ca3af'};
              background:${isActive ? '#dcfce7' : '#f3f4f6'};">
              ${isActive ? 'Active' : 'Hidden'}
            </span>
          </td>
          <td style="padding:14px 16px;">
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="al-action-btn al-btn-edit" data-id="${escapeHtml(l.id)}">Edit</button>
              <button type="button" class="al-action-btn al-btn-toggle ${isActive ? 'is-active' : 'is-hidden'}" data-id="${escapeHtml(l.id)}" data-active="${isActive}">${isActive ? 'Hide' : 'Show'}</button>
              <button type="button" class="al-action-btn al-btn-delete" data-id="${escapeHtml(l.id)}" data-name="${safeName}">Delete</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    tbody.querySelectorAll('.al-btn-edit').forEach(btn => {
      btn.addEventListener('click', () => {
        const leader = this.leaders.find(l => String(l.id) === String(btn.dataset.id));
        if (leader) this.openForm(leader);
      });
    });

    tbody.querySelectorAll('.al-btn-toggle').forEach(btn => {
      btn.addEventListener('click', () => {
        this.toggleActive(btn.dataset.id, btn.dataset.active === 'true');
      });
    });

    tbody.querySelectorAll('.al-btn-delete').forEach(btn => {
      btn.addEventListener('click', () => {
        this.deleteLeader(btn.dataset.id, btn.dataset.name);
      });
    });
  }

  // ─── Render ───────────────────────────────────────────────────────────────

  async render() {
    this.container.innerHTML = AdminLayout.getLayout(this._buildHTML(), '/admin/leadership');
    await this.fetchLeaders();
    this._bindEvents();
  }

  _buildHTML() {
    return `
      <!-- Toast -->
      <div id="al-toast" class="al-toast"></div>

      <!-- Page Header -->
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:28px;flex-wrap:wrap;gap:12px;">
        <div>
          <h1 style="font-family:'Playfair Display',serif;font-size:28px;color:#111827;margin:0 0 4px;">Leadership</h1>
          <p style="color:#6b7280;font-size:14px;margin:0;">Manage pastoral team and executive committee members</p>
        </div>
        <button id="al-add-btn" type="button" class="al-primary-btn">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Add Leader
        </button>
      </div>

      <!-- Stats Row -->
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-bottom:24px;">
        ${[
          { id: 'al-stat-total',    label: 'Total Members',       icon: '👥', color: '#003F3A', bg: '#ecfdf5' },
          { id: 'al-stat-pastoral', label: 'Pastoral Team',       icon: '✝',  color: '#1d4ed8', bg: '#eff6ff' },
          { id: 'al-stat-exec',     label: 'Executive Committee', icon: '⭐', color: '#7c3aed', bg: '#f5f3ff' }
        ].map(s => `
          <div style="background:white;border-radius:12px;padding:20px;border:1px solid #e5e7eb;display:flex;align-items:center;gap:14px;">
            <div style="width:44px;height:44px;border-radius:10px;background:${s.bg};display:flex;align-items:center;justify-content:center;font-size:20px;">${s.icon}</div>
            <div>
              <div id="${s.id}" style="font-size:26px;font-weight:700;color:${s.color};line-height:1;">—</div>
              <div style="font-size:12px;color:#6b7280;margin-top:2px;">${s.label}</div>
            </div>
          </div>
        `).join('')}
      </div>

      <!-- Filter Tabs -->
      <div style="display:flex;gap:8px;margin-bottom:16px;flex-wrap:wrap;">
        ${[
          { val: 'all',       label: 'All Members' },
          { val: 'pastoral',  label: 'Pastoral Team' },
          { val: 'executive', label: 'Executive Committee' }
        ].map(f => `
          <button type="button" class="al-filter-btn${f.val === 'all' ? ' active' : ''}" data-filter="${f.val}"
            style="padding:7px 16px;border-radius:20px;border:1px solid ${f.val === 'all' ? '#003F3A' : '#e5e7eb'};
                   background:${f.val === 'all' ? '#003F3A' : 'white'};
                   color:${f.val === 'all' ? 'white' : '#374151'};
                   font-size:13px;font-weight:500;cursor:pointer;transition:all 0.2s;">
            ${f.label}
          </button>
        `).join('')}
      </div>

      <!-- Table -->
      <div class="admin-table-scroll admin-leadership-table-wrap" style="background:white;border-radius:12px;border:1px solid #e5e7eb;">
        <table class="admin-leadership-table" style="width:100%;border-collapse:collapse;">
          <thead>
            <tr style="background:#f8fafc;border-bottom:1px solid #e5e7eb;">
              <th style="padding:12px 16px;text-align:left;font-size:12px;font-weight:600;color:#6b7280;text-transform:uppercase;letter-spacing:0.5px;">Name</th>
              <th style="padding:12px 16px;text-align:left;font-size:12px;font-weight:600;color:#6b7280;text-transform:uppercase;letter-spacing:0.5px;">Role</th>
              <th style="padding:12px 16px;text-align:left;font-size:12px;font-weight:600;color:#6b7280;text-transform:uppercase;letter-spacing:0.5px;">Category</th>
              <th style="padding:12px 16px;text-align:left;font-size:12px;font-weight:600;color:#6b7280;text-transform:uppercase;letter-spacing:0.5px;">Order</th>
              <th style="padding:12px 16px;text-align:left;font-size:12px;font-weight:600;color:#6b7280;text-transform:uppercase;letter-spacing:0.5px;">Status</th>
              <th style="padding:12px 16px;text-align:left;font-size:12px;font-weight:600;color:#6b7280;text-transform:uppercase;letter-spacing:0.5px;">Actions</th>
            </tr>
          </thead>
          <tbody id="al-tbody">
            <tr><td colspan="6" style="text-align:center;padding:48px;color:#94a3b8;">Loading…</td></tr>
          </tbody>
        </table>
      </div>

      <!-- Add/Edit Modal -->
      <div id="al-modal" class="al-modal-overlay" style="position:fixed;inset:0;z-index:1000;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,0.5);backdrop-filter:blur(4px);">
        <div class="al-modal-panel" style="background:white;border-radius:16px;padding:32px;width:100%;max-width:540px;max-height:90vh;overflow-y:auto;position:relative;margin:16px;">
          <button type="button" id="al-modal-close" style="position:absolute;top:16px;right:16px;background:none;border:none;cursor:pointer;padding:4px;">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6b7280" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>

          <h2 id="al-modal-title" style="font-family:'Playfair Display',serif;font-size:22px;color:#111827;margin:0 0 24px;">Add New Leader</h2>

          <form id="al-form">
            <!-- Photo -->
            <div style="display:flex;align-items:center;gap:16px;margin-bottom:20px;">
              <div id="al-img-preview">
                <div style="width:90px;height:90px;border-radius:50%;background:#f1f5f9;display:flex;align-items:center;justify-content:center;border:3px dashed #cbd5e1;">
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="1.5"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>
                </div>
              </div>
              <div style="flex:1;">
                <div style="font-size:13px;font-weight:600;color:#374151;margin-bottom:8px;">Profile Photo</div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                  <button type="button" id="al-upload-btn" class="al-photo-btn al-photo-btn-primary">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                    Upload Photo
                  </button>
                  <button type="button" id="al-pick-media" class="al-photo-btn">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                    Pick from Media Library
                  </button>
                  <button type="button" id="al-clear-img" class="al-photo-btn al-photo-btn-clear" style="display:none;">Remove</button>
                </div>
                <input type="file" id="al-file-input" accept="image/jpeg,image/png,image/webp" style="display:none;">
                <input type="hidden" id="al-img-url" value="">
                <div style="font-size:11px;color:#9ca3af;margin-top:6px;">Upload a photo directly (JPG, PNG, WebP up to 5MB) or pick from Media Library.</div>
              </div>
            </div>

            <!-- Name -->
            <div style="margin-bottom:16px;">
              <label style="display:block;font-size:13px;font-weight:600;color:#374151;margin-bottom:6px;">Name <span style="color:#dc2626;">*</span></label>
              <input name="l-name" type="text" placeholder="Rev. Dr. Full Name" required class="al-input">
            </div>

            <!-- Role -->
            <div style="margin-bottom:16px;">
              <label style="display:block;font-size:13px;font-weight:600;color:#374151;margin-bottom:6px;">Role / Title <span style="color:#dc2626;">*</span></label>
              <input name="l-role" type="text" placeholder="e.g. Senior Pastor, Pastor, or Associate Pastor / Outreach Pastor" required class="al-input">
            </div>

            <!-- Category + Order (2-col) -->
            <div class="al-form-grid" style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px;">
              <div>
                <label style="display:block;font-size:13px;font-weight:600;color:#374151;margin-bottom:6px;">Category</label>
                <select name="l-category" class="al-input" style="background:white;">
                  <option value="pastoral">Pastoral Team</option>
                  <option value="executive">Executive Committee</option>
                </select>
              </div>
              <div>
                <label style="display:block;font-size:13px;font-weight:600;color:#374151;margin-bottom:6px;">Display Order</label>
                <input name="l-order_index" type="number" min="1" placeholder="99" class="al-input">
              </div>
            </div>

            <!-- Bio -->
            <div style="margin-bottom:16px;">
              <label style="display:block;font-size:13px;font-weight:600;color:#374151;margin-bottom:6px;">Short Bio</label>
              <textarea name="l-bio" rows="4" placeholder="A brief description about this person's ministry and role…" class="al-input" style="resize:vertical;font-family:inherit;"></textarea>
            </div>

            <!-- Active toggle -->
            <div style="display:flex;align-items:center;gap:10px;margin-bottom:24px;">
              <label class="al-toggle">
                <input type="checkbox" name="l-is_active" checked style="display:none;">
                <span class="al-toggle-track">
                  <span class="al-toggle-thumb"></span>
                </span>
              </label>
              <span style="font-size:13px;color:#374151;font-weight:500;">Show on website</span>
            </div>

            <!-- Actions -->
            <div class="al-form-actions" style="display:flex;gap:10px;justify-content:flex-end;">
              <button type="button" id="al-form-cancel" class="al-cancel-btn">Cancel</button>
              <button type="submit" id="al-form-save" class="al-save-btn">Save Leader</button>
            </div>
          </form>
        </div>
      </div>

      <!-- Media Picker Modal -->
      <div id="al-media-picker" class="al-modal-overlay" style="position:fixed;inset:0;z-index:1100;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,0.6);backdrop-filter:blur(4px);">
        <div class="al-modal-panel" style="background:white;border-radius:16px;padding:28px;width:100%;max-width:680px;max-height:80vh;overflow-y:auto;margin:16px;position:relative;">
          <button type="button" id="al-media-picker-close" style="position:absolute;top:16px;right:16px;background:none;border:none;cursor:pointer;">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6b7280" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
          <h3 style="font-family:'Playfair Display',serif;font-size:20px;color:#111827;margin:0 0 20px;">Pick from Media Library</h3>
          <div id="al-media-grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:12px;"></div>
        </div>
      </div>

      <style>
        #al-modal.open { display: flex !important; }
        #al-media-picker.open { display: flex !important; }

        .al-primary-btn {
          display: inline-flex; align-items: center; gap: 8px;
          padding: 10px 22px; border-radius: 8px; border: none;
          background: #003F3A; color: white; font-weight: 600; font-size: 14px;
          cursor: pointer; transition: background 0.2s;
        }
        .al-primary-btn:hover { background: #00564f; }

        .al-input {
          width: 100%; padding: 9px 12px; border: 1px solid #e5e7eb;
          border-radius: 8px; font-size: 14px; box-sizing: border-box;
          outline: none; transition: border-color 0.2s;
        }
        .al-input:focus { border-color: #003F3A; }

        .al-photo-btn {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 7px 12px; border-radius: 7px; border: 1px solid #e5e7eb;
          background: #f8fafc; color: #374151; font-size: 12px; font-weight: 500;
          cursor: pointer; transition: background 0.15s;
        }
        .al-photo-btn:hover { background: #f1f5f9; }
        .al-photo-btn-primary {
          background: #ecfdf5; border-color: #a7f3d0; color: #003F3A;
        }
        .al-photo-btn-primary:hover { background: #d1fae5; }
        .al-photo-btn-clear {
          background: white; border-color: #fee2e2; color: #dc2626;
        }
        .al-photo-btn-clear:hover { background: #fef2f2; }

        .al-action-btn {
          padding: 6px 12px; border-radius: 6px; font-size: 13px;
          cursor: pointer; font-weight: 500; transition: all 0.15s;
        }
        .al-btn-edit {
          border: 1px solid #e5e7eb; background: white; color: #374151;
        }
        .al-btn-edit:hover { background: #f9fafb; }
        .al-btn-toggle.is-active {
          border: 1px solid #fef08a; background: #fefce8; color: #a16207;
        }
        .al-btn-toggle.is-active:hover { background: #fef9c3; }
        .al-btn-toggle.is-hidden {
          border: 1px solid #bbf7d0; background: #f0fdf4; color: #15803d;
        }
        .al-btn-toggle.is-hidden:hover { background: #dcfce7; }
        .al-btn-delete {
          border: 1px solid #fee2e2; background: white; color: #dc2626;
        }
        .al-btn-delete:hover { background: #fef2f2; }

        .al-cancel-btn {
          padding: 10px 20px; border-radius: 8px; border: 1px solid #e5e7eb;
          background: white; color: #374151; font-size: 14px; font-weight: 500; cursor: pointer;
        }
        .al-cancel-btn:hover { background: #f9fafb; }
        .al-save-btn {
          padding: 10px 24px; border-radius: 8px; border: none;
          background: #003F3A; color: white; font-size: 14px; font-weight: 600;
          cursor: pointer; transition: background 0.2s;
        }
        .al-save-btn:hover { background: #00564f; }
        .al-save-btn:disabled { opacity: 0.65; cursor: not-allowed; }

        .al-toast {
          position: fixed; bottom: 28px; right: 28px; z-index: 9999;
          padding: 13px 22px; border-radius: 10px; font-size: 14px; font-weight: 500;
          color: white; opacity: 0; pointer-events: none;
          transform: translateY(10px); transition: all 0.3s ease;
          font-family: 'Inter', sans-serif; box-shadow: 0 4px 20px rgba(0,0,0,0.15);
        }
        .al-toast.show { opacity: 1; pointer-events: auto; transform: translateY(0); }
        .al-toast-success { background: #003F3A; }
        .al-toast-error   { background: #dc2626; }

        .al-toggle { display: inline-flex; cursor: pointer; }
        .al-toggle-track {
          display: inline-block; width: 44px; height: 24px; border-radius: 12px;
          background: #e5e7eb; position: relative; transition: background 0.2s;
        }
        .al-toggle input:checked + .al-toggle-track { background: #003F3A; }
        .al-toggle-thumb {
          position: absolute; top: 2px; left: 2px; width: 20px; height: 20px;
          border-radius: 50%; background: white; transition: transform 0.2s;
          box-shadow: 0 1px 4px rgba(0,0,0,0.2);
        }
        .al-toggle input:checked + .al-toggle-track .al-toggle-thumb { transform: translateX(20px); }

        .al-filter-btn.active {
          background: #003F3A !important; color: white !important;
          border-color: #003F3A !important;
        }

        .al-media-item {
          cursor: pointer; border-radius: 8px; padding: 6px;
          border: 2px solid transparent; transition: all 0.15s;
        }
        .al-media-item:hover { border-color: #003F3A; background: #f0fdf4; }

        #al-tbody tr { border-bottom: 1px solid #f1f5f9; transition: background 0.15s; }
        #al-tbody tr:hover { background: #fafafa; }
        #al-tbody tr:last-child { border-bottom: none; }
      </style>
    `;
  }

  // ─── Events ───────────────────────────────────────────────────────────────

  _bindEvents() {
    // Add button
    document.getElementById('al-add-btn')?.addEventListener('click', () => this.openForm());

    // Modal close
    document.getElementById('al-modal-close')?.addEventListener('click', () => this.closeForm());
    document.getElementById('al-form-cancel')?.addEventListener('click', () => this.closeForm());
    document.getElementById('al-modal')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) this.closeForm();
    });

    // Direct photo upload
    const fileInput = document.getElementById('al-file-input');
    document.getElementById('al-upload-btn')?.addEventListener('click', () => fileInput?.click());
    fileInput?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        this.showToast('Only JPG, PNG, and WebP images are allowed.', 'error');
        fileInput.value = '';
        return;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        this.showToast('Image must be 5MB or smaller.', 'error');
        fileInput.value = '';
        return;
      }
      this.selectedFile = file;
      this._revokePreviewObjectUrl();
      this._previewObjectUrl = URL.createObjectURL(file);
      this._setImagePreview(this._previewObjectUrl);
    });

    // Remove photo
    document.getElementById('al-clear-img')?.addEventListener('click', () => {
      this.selectedFile = null;
      this._revokePreviewObjectUrl();
      if (fileInput) fileInput.value = '';
      document.getElementById('al-img-url').value = '';
      this._setImagePreview('');
    });

    // Media picker
    document.getElementById('al-pick-media')?.addEventListener('click', () => this.openMediaPicker());
    document.getElementById('al-media-picker-close')?.addEventListener('click', () => {
      document.getElementById('al-media-picker').classList.remove('open');
    });
    document.getElementById('al-media-picker')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) document.getElementById('al-media-picker').classList.remove('open');
    });

    // Form submit
    document.getElementById('al-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.saveLeader(e.target);
    });

    // Filter tabs
    document.querySelectorAll('.al-filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.al-filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.filterCategory = btn.dataset.filter;
        this.renderTable();
      });
    });
  }
}
