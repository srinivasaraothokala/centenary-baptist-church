import { API_BASE } from '../apiConfig.js';
import { supabaseClient } from '../supabaseFrontendClient.js';
import { AdminLayout } from './AdminLayout.js';
import { escapeHtml } from './html.js';

const CATEGORIES = [
  'IT & Software',
  'Fresher / Internship',
  'BPO / Finance',
  'Healthcare',
  'Church / CBC School',
  'Other'
];

const JOB_TYPES = ['Full-Time', 'Internship', 'Part-Time', 'Contract'];
const WORK_MODES = ['On-site', 'Hybrid', 'Remote'];

export class AdminCareers {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.jobs = [];
    this.editingId = null;
    this.filterCategory = 'all';
    this.searchQuery = '';
    this.API_URL = `${API_BASE}/careers`;
  }

  async authHeaders(isFormData = false) {
    const { data: { session } } = await supabaseClient.auth.getSession();
    const headers = { Authorization: `Bearer ${session?.access_token}` };
    if (!isFormData) headers['Content-Type'] = 'application/json';
    return headers;
  }

  // ─── Data ─────────────────────────────────────────────────────────────────

  async fetchJobs() {
    try {
      const res = await fetch(`${this.API_URL}?all=true`, {
        headers: await this.authHeaders(),
        cache: 'no-store'
      });
      if (!res.ok) throw new Error('Failed to fetch jobs');
      const data = await res.json();
      this.jobs = Array.isArray(data) ? data : [];
      this.renderTable();
      this.updateStats();
    } catch (err) {
      console.error(err);
      this.showToast('Failed to load career openings.', 'error');
    }
  }

  // ─── Toast ────────────────────────────────────────────────────────────────

  showToast(msg, type = 'success') {
    const toast = document.getElementById('acj-toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.className = `acj-toast acj-toast-${type} show`;
    setTimeout(() => toast.classList.remove('show'), 3200);
  }

  // ─── Stats ────────────────────────────────────────────────────────────────

  updateStats() {
    const total = this.jobs.length;
    const open = this.jobs.filter(j => j.is_active !== false).length;
    const closed = total - open;
    const el = id => document.getElementById(id);
    if (el('acj-stat-total')) el('acj-stat-total').textContent = total;
    if (el('acj-stat-open')) el('acj-stat-open').textContent = open;
    if (el('acj-stat-closed')) el('acj-stat-closed').textContent = closed;
  }

  // ─── Modal ────────────────────────────────────────────────────────────────

  openForm(job = null) {
    this.editingId = job ? job.id : null;
    const modal = document.getElementById('acj-modal');
    const title = document.getElementById('acj-modal-title');
    const form = document.getElementById('acj-form');

    title.textContent = job ? 'Edit Job Opening' : 'Post New Job Opening';

    form['j-title'].value = job?.title || '';
    form['j-company'].value = job?.company || '';
    form['j-category'].value = job?.category || 'IT & Software';
    form['j-job_type'].value = job?.job_type || 'Full-Time';
    form['j-work_mode'].value = job?.work_mode || 'On-site';
    form['j-location'].value = job?.location || 'Hyderabad / Secunderabad';
    form['j-experience'].value = job?.experience || '';
    form['j-salary_range'].value = job?.salary_range || '';
    form['j-skills'].value = job?.skills || '';
    form['j-description'].value = job?.description || '';
    form['j-referred_by'].value = job?.referred_by || '';
    form['j-deadline'].value = job?.deadline ? String(job.deadline).slice(0, 10) : '';
    form['j-apply_url'].value = job?.apply_url || '';
    form['j-apply_email'].value = job?.apply_email || '';
    form['j-apply_phone'].value = job?.apply_phone || '';
    form['j-is_active'].checked = job ? job.is_active !== false : true;

    modal.classList.add('open');
    form['j-title'].focus();
  }

  closeForm() {
    document.getElementById('acj-modal')?.classList.remove('open');
    this.editingId = null;
  }

  // ─── Save ─────────────────────────────────────────────────────────────────

  async saveJob(form) {
    const payload = {
      title: form['j-title'].value.trim(),
      company: form['j-company'].value.trim(),
      category: form['j-category'].value,
      job_type: form['j-job_type'].value,
      work_mode: form['j-work_mode'].value,
      location: form['j-location'].value.trim(),
      experience: form['j-experience'].value.trim() || null,
      salary_range: form['j-salary_range'].value.trim() || null,
      skills: form['j-skills'].value.trim() || null,
      description: form['j-description'].value.trim(),
      referred_by: form['j-referred_by'].value.trim() || null,
      deadline: form['j-deadline'].value.trim() || null,
      apply_url: form['j-apply_url'].value.trim() || null,
      apply_email: form['j-apply_email'].value.trim() || null,
      apply_phone: form['j-apply_phone'].value.trim() || null,
      is_active: form['j-is_active'].checked
    };

    if (!payload.title || !payload.company || !payload.location || !payload.description) {
      this.showToast('Job Title, Company, Location, and Description are required.', 'error');
      return;
    }

    if (!payload.apply_url && !payload.apply_email && !payload.apply_phone) {
      this.showToast('Provide at least one way to apply (Apply Link, Email, or Phone/WhatsApp).', 'error');
      return;
    }

    const saveBtn = document.getElementById('acj-form-save');
    const origLabel = saveBtn?.textContent || 'Save Job';
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.textContent = 'Saving…';
    }

    try {
      const url = this.editingId ? `${this.API_URL}/${this.editingId}` : this.API_URL;
      const method = this.editingId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: await this.authHeaders(false),
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to save job');
      }

      this.showToast(this.editingId ? 'Job opening updated!' : 'Job opening posted!');
      this.closeForm();
      await this.fetchJobs();
      window.dispatchEvent(new CustomEvent('careersUpdated'));
    } catch (err) {
      this.showToast(err.message || 'Failed to save job.', 'error');
    } finally {
      if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.textContent = origLabel;
      }
    }
  }

  // ─── Toggle Open/Closed ───────────────────────────────────────────────────

  async toggleActive(id, currentActive) {
    try {
      const res = await fetch(`${this.API_URL}/${id}`, {
        method: 'PUT',
        headers: await this.authHeaders(false),
        body: JSON.stringify({ is_active: !currentActive })
      });
      if (!res.ok) throw new Error('Update failed');
      this.showToast(!currentActive ? 'Job reopened on website.' : 'Job closed and hidden from website.');
      await this.fetchJobs();
      window.dispatchEvent(new CustomEvent('careersUpdated'));
    } catch {
      this.showToast('Failed to update job status.', 'error');
    }
  }

  // ─── Delete ───────────────────────────────────────────────────────────────

  async deleteJob(id, title) {
    if (!confirm(`Delete "${title}"? This cannot be undone.`)) return;
    try {
      const res = await fetch(`${this.API_URL}/${id}`, {
        method: 'DELETE',
        headers: await this.authHeaders()
      });
      if (!res.ok) throw new Error('Delete failed');
      this.showToast(`"${title}" deleted.`);
      await this.fetchJobs();
      window.dispatchEvent(new CustomEvent('careersUpdated'));
    } catch {
      this.showToast('Failed to delete job.', 'error');
    }
  }

  // ─── Table Render ─────────────────────────────────────────────────────────

  renderTable() {
    const tbody = document.getElementById('acj-tbody');
    if (!tbody) return;

    const q = this.searchQuery.trim().toLowerCase();
    const filtered = this.jobs.filter(j => {
      if (this.filterCategory !== 'all' && j.category !== this.filterCategory) return false;
      if (!q) return true;
      const hay = [j.title, j.company, j.location, j.skills, j.category, j.referred_by]
        .filter(Boolean).join(' ').toLowerCase();
      return hay.includes(q);
    });

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:48px;color:#94a3b8;font-size:15px;">No job openings found. Click "Post New Job" to add an opportunity.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered.map(j => {
      const isOpen = j.is_active !== false;
      const safeTitle = escapeHtml(j.title);
      const safeCompany = escapeHtml(j.company);

      const channels = [];
      if (j.apply_url) channels.push('<span class="acj-ch-badge">Link</span>');
      if (j.apply_email) channels.push('<span class="acj-ch-badge">Email</span>');
      if (j.apply_phone) channels.push('<span class="acj-ch-badge">Phone</span>');

      const deadlineLabel = j.deadline
        ? `<div style="font-size:11px;color:#9a3412;margin-top:4px;">Due: ${escapeHtml(String(j.deadline).slice(0, 10))}</div>`
        : '';

      return `
        <tr>
          <td style="padding:14px 16px;">
            <div style="font-weight:600;color:#111827;font-size:14px;">${safeTitle}</div>
            <div style="font-size:13px;color:#5b181f;font-weight:500;margin-top:2px;">${safeCompany}</div>
            ${j.referred_by ? `<div style="font-size:11px;color:#6b7280;margin-top:2px;">Shared by: ${escapeHtml(j.referred_by)}</div>` : ''}
          </td>
          <td style="padding:14px 16px;">
            <span style="display:inline-flex;padding:3px 10px;border-radius:20px;font-size:12px;font-weight:600;color:#003F3A;background:#ecfdf5;">${escapeHtml(j.category || 'IT & Software')}</span>
            <div style="font-size:12px;color:#6b7280;margin-top:4px;">${escapeHtml(j.job_type || 'Full-Time')} · ${escapeHtml(j.work_mode || 'On-site')}</div>
          </td>
          <td style="padding:14px 16px;font-size:13px;color:#374151;">
            <div>${escapeHtml(j.location || 'Hyderabad')}</div>
            ${j.experience ? `<div style="font-size:12px;color:#6b7280;margin-top:2px;">${escapeHtml(j.experience)}</div>` : ''}
          </td>
          <td style="padding:14px 16px;">
            <div style="display:flex;gap:4px;flex-wrap:wrap;">${channels.join('') || '—'}</div>
            ${deadlineLabel}
          </td>
          <td style="padding:14px 16px;">
            <span style="display:inline-flex;padding:3px 10px;border-radius:20px;font-size:12px;font-weight:600;
              color:${isOpen ? '#166534' : '#6b7280'};
              background:${isOpen ? '#dcfce7' : '#f3f4f6'};">
              ${isOpen ? 'Open' : 'Closed'}
            </span>
          </td>
          <td style="padding:14px 16px;">
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="acj-action-btn acj-btn-edit" data-id="${escapeHtml(j.id)}">Edit</button>
              <button type="button" class="acj-action-btn acj-btn-toggle ${isOpen ? 'is-open' : 'is-closed'}" data-id="${escapeHtml(j.id)}" data-active="${isOpen}">${isOpen ? 'Close' : 'Reopen'}</button>
              <button type="button" class="acj-action-btn acj-btn-delete" data-id="${escapeHtml(j.id)}" data-title="${safeTitle}">Delete</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    tbody.querySelectorAll('.acj-btn-edit').forEach(btn => {
      btn.addEventListener('click', () => {
        const job = this.jobs.find(j => String(j.id) === String(btn.dataset.id));
        if (job) this.openForm(job);
      });
    });

    tbody.querySelectorAll('.acj-btn-toggle').forEach(btn => {
      btn.addEventListener('click', () => {
        this.toggleActive(btn.dataset.id, btn.dataset.active === 'true');
      });
    });

    tbody.querySelectorAll('.acj-btn-delete').forEach(btn => {
      btn.addEventListener('click', () => {
        this.deleteJob(btn.dataset.id, btn.dataset.title);
      });
    });
  }

  // ─── Render ───────────────────────────────────────────────────────────────

  async render() {
    this.container.innerHTML = AdminLayout.getLayout(this._buildHTML(), '/admin/careers');
    await this.fetchJobs();
    this._bindEvents();
  }

  _buildHTML() {
    const categoryOptions = CATEGORIES.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
    const typeOptions = JOB_TYPES.map(t => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');
    const modeOptions = WORK_MODES.map(m => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join('');

    return `
      <div id="acj-toast" class="acj-toast"></div>

      <!-- Page Header -->
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:28px;flex-wrap:wrap;gap:12px;">
        <div>
          <h1 style="font-family:'Playfair Display',serif;font-size:28px;color:#111827;margin:0 0 4px;">Careers &amp; Job Board</h1>
          <p style="color:#6b7280;font-size:14px;margin:0;">Post IT and career openings for the church community</p>
        </div>
        <button id="acj-add-btn" type="button" class="acj-primary-btn">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Post New Job
        </button>
      </div>

      <!-- Stats Row -->
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-bottom:24px;">
        ${[
          { id: 'acj-stat-total',  label: 'Total Jobs',     icon: '💼', color: '#003F3A', bg: '#ecfdf5' },
          { id: 'acj-stat-open',   label: 'Open (Active)',  icon: '✅', color: '#166534', bg: '#dcfce7' },
          { id: 'acj-stat-closed', label: 'Closed (Hidden)', icon: '⏸', color: '#6b7280', bg: '#f3f4f6' }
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

      <!-- Filter + Search Bar -->
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:16px;flex-wrap:wrap;">
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="acj-filter-btn active" data-filter="all">All</button>
          ${CATEGORIES.map(c => `<button type="button" class="acj-filter-btn" data-filter="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join('')}
        </div>
        <input type="text" id="acj-search" class="acj-search-input" placeholder="Search title, company, skill...">
      </div>

      <!-- Table -->
      <div class="admin-table-scroll" style="background:white;border-radius:12px;border:1px solid #e5e7eb;">
        <table style="width:100%;border-collapse:collapse;min-width:860px;">
          <thead>
            <tr style="background:#f8fafc;border-bottom:1px solid #e5e7eb;">
              <th style="padding:12px 16px;text-align:left;font-size:12px;font-weight:600;color:#6b7280;text-transform:uppercase;letter-spacing:0.5px;">Job &amp; Company</th>
              <th style="padding:12px 16px;text-align:left;font-size:12px;font-weight:600;color:#6b7280;text-transform:uppercase;letter-spacing:0.5px;">Category / Type</th>
              <th style="padding:12px 16px;text-align:left;font-size:12px;font-weight:600;color:#6b7280;text-transform:uppercase;letter-spacing:0.5px;">Location &amp; Exp</th>
              <th style="padding:12px 16px;text-align:left;font-size:12px;font-weight:600;color:#6b7280;text-transform:uppercase;letter-spacing:0.5px;">Apply Via</th>
              <th style="padding:12px 16px;text-align:left;font-size:12px;font-weight:600;color:#6b7280;text-transform:uppercase;letter-spacing:0.5px;">Status</th>
              <th style="padding:12px 16px;text-align:left;font-size:12px;font-weight:600;color:#6b7280;text-transform:uppercase;letter-spacing:0.5px;">Actions</th>
            </tr>
          </thead>
          <tbody id="acj-tbody">
            <tr><td colspan="6" style="text-align:center;padding:48px;color:#94a3b8;">Loading…</td></tr>
          </tbody>
        </table>
      </div>

      <!-- Add / Edit Job Modal -->
      <div id="acj-modal" class="acj-modal-overlay">
        <div class="acj-modal-panel">
          <button type="button" id="acj-modal-close" style="position:absolute;top:16px;right:16px;background:none;border:none;cursor:pointer;padding:4px;">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6b7280" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>

          <h2 id="acj-modal-title" style="font-family:'Playfair Display',serif;font-size:22px;color:#111827;margin:0 0 20px;">Post New Job Opening</h2>

          <form id="acj-form">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:14px;">
              <div>
                <label class="acj-label">Job Title <span style="color:#dc2626;">*</span></label>
                <input name="j-title" type="text" placeholder="e.g. Junior Software Developer" required class="acj-input">
              </div>
              <div>
                <label class="acj-label">Company Name <span style="color:#dc2626;">*</span></label>
                <input name="j-company" type="text" placeholder="e.g. Infosys / TCS / ABC Tech" required class="acj-input">
              </div>
            </div>

            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:14px;">
              <div>
                <label class="acj-label">Category <span style="color:#dc2626;">*</span></label>
                <select name="j-category" class="acj-input" style="background:white;">${categoryOptions}</select>
              </div>
              <div>
                <label class="acj-label">Job Type</label>
                <select name="j-job_type" class="acj-input" style="background:white;">${typeOptions}</select>
              </div>
              <div>
                <label class="acj-label">Work Mode</label>
                <select name="j-work_mode" class="acj-input" style="background:white;">${modeOptions}</select>
              </div>
            </div>

            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:14px;">
              <div>
                <label class="acj-label">Location <span style="color:#dc2626;">*</span></label>
                <input name="j-location" type="text" value="Hyderabad / Secunderabad" required class="acj-input">
              </div>
              <div>
                <label class="acj-label">Experience</label>
                <input name="j-experience" type="text" placeholder="e.g. Fresher, 0–2 Years" class="acj-input">
              </div>
              <div>
                <label class="acj-label">Salary / Package</label>
                <input name="j-salary_range" type="text" placeholder="e.g. ₹4–6 LPA (Optional)" class="acj-input">
              </div>
            </div>

            <div style="margin-bottom:14px;">
              <label class="acj-label">Key Skills (comma-separated)</label>
              <input name="j-skills" type="text" placeholder="e.g. Java, React, SQL, Manual Testing" class="acj-input">
            </div>

            <div style="margin-bottom:14px;">
              <label class="acj-label">Job Description &amp; Requirements <span style="color:#dc2626;">*</span></label>
              <textarea name="j-description" rows="4" required placeholder="Describe responsibilities, eligibility, qualification, and interview/walk-in details…" class="acj-input" style="resize:vertical;font-family:inherit;"></textarea>
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px;">
              <div>
                <label class="acj-label">Referred / Shared By</label>
                <input name="j-referred_by" type="text" placeholder="Optional church member name" class="acj-input">
              </div>
              <div>
                <label class="acj-label">Last Date to Apply</label>
                <input name="j-deadline" type="date" class="acj-input">
              </div>
            </div>

            <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px;margin-bottom:16px;">
              <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;color:#003F3A;margin-bottom:10px;">
                How to Apply <span style="font-weight:500;color:#64748b;text-transform:none;">(provide at least one)</span>
              </div>
              <div style="margin-bottom:10px;">
                <label class="acj-label">Apply Link (URL)</label>
                <input name="j-apply_url" type="url" placeholder="https://company.com/careers/job-id" class="acj-input" style="background:white;">
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
                <div>
                  <label class="acj-label">Referral / HR Email</label>
                  <input name="j-apply_email" type="email" placeholder="hr@company.com" class="acj-input" style="background:white;">
                </div>
                <div>
                  <label class="acj-label">Contact Phone / WhatsApp</label>
                  <input name="j-apply_phone" type="text" placeholder="+91 98765 43210" class="acj-input" style="background:white;">
                </div>
              </div>
            </div>

            <div style="display:flex;align-items:center;gap:10px;margin-bottom:20px;">
              <label class="acj-toggle">
                <input type="checkbox" name="j-is_active" checked style="display:none;">
                <span class="acj-toggle-track"><span class="acj-toggle-thumb"></span></span>
              </label>
              <span style="font-size:13px;color:#374151;font-weight:500;">Show on website (Open for applications)</span>
            </div>

            <div style="display:flex;gap:10px;justify-content:flex-end;">
              <button type="button" id="acj-form-cancel" class="acj-cancel-btn">Cancel</button>
              <button type="submit" id="acj-form-save" class="acj-save-btn">Save Job</button>
            </div>
          </form>
        </div>
      </div>

      <style>
        .acj-primary-btn {
          display: inline-flex; align-items: center; gap: 8px;
          padding: 10px 22px; border-radius: 8px; border: none;
          background: #003F3A; color: white; font-weight: 600; font-size: 14px;
          cursor: pointer; transition: background 0.2s;
        }
        .acj-primary-btn:hover { background: #00564f; }

        .acj-filter-btn {
          padding: 7px 14px; border-radius: 20px; border: 1px solid #e5e7eb;
          background: white; color: #374151; font-size: 13px; font-weight: 500;
          cursor: pointer; transition: all 0.2s;
        }
        .acj-filter-btn.active {
          background: #003F3A; color: white; border-color: #003F3A;
        }

        .acj-search-input {
          padding: 8px 14px; border: 1px solid #e5e7eb; border-radius: 8px;
          font-size: 13px; min-width: 240px; outline: none;
        }
        .acj-search-input:focus { border-color: #003F3A; }

        .acj-ch-badge {
          display: inline-flex; padding: 2px 8px; border-radius: 6px;
          font-size: 11px; font-weight: 600; background: #f1f5f9; color: #334155;
        }

        .acj-action-btn {
          padding: 6px 12px; border-radius: 6px; font-size: 13px;
          cursor: pointer; font-weight: 500; transition: all 0.15s;
        }
        .acj-btn-edit { border: 1px solid #e5e7eb; background: white; color: #374151; }
        .acj-btn-edit:hover { background: #f9fafb; }
        .acj-btn-toggle.is-open { border: 1px solid #fef08a; background: #fefce8; color: #a16207; }
        .acj-btn-toggle.is-open:hover { background: #fef9c3; }
        .acj-btn-toggle.is-closed { border: 1px solid #bbf7d0; background: #f0fdf4; color: #15803d; }
        .acj-btn-toggle.is-closed:hover { background: #dcfce7; }
        .acj-btn-delete { border: 1px solid #fee2e2; background: white; color: #dc2626; }
        .acj-btn-delete:hover { background: #fef2f2; }

        .acj-modal-overlay {
          position: fixed; inset: 0; z-index: 1000; display: none;
          align-items: center; justify-content: center;
          background: rgba(0, 0, 0, 0.5); backdrop-filter: blur(4px);
        }
        .acj-modal-overlay.open { display: flex; }
        .acj-modal-panel {
          background: white; border-radius: 16px; padding: 28px;
          width: 100%; max-width: 660px; max-height: 90vh;
          overflow-y: auto; position: relative; margin: 16px;
        }

        .acj-label {
          display: block; font-size: 12px; font-weight: 600;
          color: #374151; margin-bottom: 5px;
        }
        .acj-input {
          width: 100%; padding: 9px 12px; border: 1px solid #e5e7eb;
          border-radius: 8px; font-size: 14px; box-sizing: border-box;
          outline: none; transition: border-color 0.2s;
        }
        .acj-input:focus { border-color: #003F3A; }

        .acj-cancel-btn {
          padding: 10px 20px; border-radius: 8px; border: 1px solid #e5e7eb;
          background: white; color: #374151; font-size: 14px; font-weight: 500; cursor: pointer;
        }
        .acj-save-btn {
          padding: 10px 24px; border-radius: 8px; border: none;
          background: #003F3A; color: white; font-size: 14px; font-weight: 600; cursor: pointer;
        }
        .acj-save-btn:hover { background: #00564f; }
        .acj-save-btn:disabled { opacity: 0.65; cursor: not-allowed; }

        .acj-toggle { display: inline-flex; cursor: pointer; }
        .acj-toggle-track {
          display: inline-block; width: 44px; height: 24px; border-radius: 12px;
          background: #e5e7eb; position: relative; transition: background 0.2s;
        }
        .acj-toggle input:checked + .acj-toggle-track { background: #003F3A; }
        .acj-toggle-thumb {
          position: absolute; top: 2px; left: 2px; width: 20px; height: 20px;
          border-radius: 50%; background: white; transition: transform 0.2s;
          box-shadow: 0 1px 4px rgba(0, 0, 0, 0.2);
        }
        .acj-toggle input:checked + .acj-toggle-track .acj-toggle-thumb { transform: translateX(20px); }

        .acj-toast {
          position: fixed; bottom: 28px; right: 28px; z-index: 9999;
          padding: 13px 22px; border-radius: 10px; font-size: 14px; font-weight: 500;
          color: white; opacity: 0; pointer-events: none;
          transform: translateY(10px); transition: all 0.3s ease;
          font-family: 'Inter', sans-serif; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
        }
        .acj-toast.show { opacity: 1; pointer-events: auto; transform: translateY(0); }
        .acj-toast-success { background: #003F3A; }
        .acj-toast-error   { background: #dc2626; }

        #acj-tbody tr { border-bottom: 1px solid #f1f5f9; transition: background 0.15s; }
        #acj-tbody tr:hover { background: #fafafa; }
        #acj-tbody tr:last-child { border-bottom: none; }
      </style>
    `;
  }

  // ─── Events ───────────────────────────────────────────────────────────────

  _bindEvents() {
    document.getElementById('acj-add-btn')?.addEventListener('click', () => this.openForm());
    document.getElementById('acj-modal-close')?.addEventListener('click', () => this.closeForm());
    document.getElementById('acj-form-cancel')?.addEventListener('click', () => this.closeForm());
    document.getElementById('acj-modal')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) this.closeForm();
    });

    document.getElementById('acj-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.saveJob(e.target);
    });

    document.querySelectorAll('.acj-filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.acj-filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.filterCategory = btn.dataset.filter;
        this.renderTable();
      });
    });

    document.getElementById('acj-search')?.addEventListener('input', (e) => {
      this.searchQuery = e.target.value;
      this.renderTable();
    });
  }
}
