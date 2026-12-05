import './CareersPage.css';
import { API_BASE } from '../apiConfig.js';
import { t } from '../i18n.js';
import { escapeHtml } from '../services/leadershipService.js';

const CATEGORIES = [
  'All',
  'IT & Software',
  'Fresher / Internship',
  'BPO / Finance',
  'Healthcare',
  'Church / CBC School',
  'Other'
];

const JOB_TYPES = [
  'All',
  'Full-Time',
  'Internship',
  'Part-Time',
  'Contract'
];

function safeHttpUrl(value) {
  if (!value || typeof value !== 'string') return '';
  try {
    const parsed = new URL(value.trim());
    return ['http:', 'https:'].includes(parsed.protocol) ? parsed.href : '';
  } catch {
    return '';
  }
}

function formatDateLabel(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function parseSkills(skillsText) {
  if (!skillsText) return [];
  return String(skillsText)
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
}

export class CareersPage {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.jobs = [];
    this.isLoading = true;
    this.loadError = false;
    this.searchQuery = '';
    this.selectedCategory = 'All';
    this.selectedType = 'All';
    this.activeJob = null;

    this._onKeyDown = (e) => {
      if (e.key === 'Escape' && this.activeJob) {
        this.closeModal();
      }
    };

    window.addEventListener('langChange', () => {
      const activePath = (window.location.hash || '').replace(/^#/, '');
      if (activePath === '/careers' || activePath.startsWith('/careers/')) {
        this._renderUI();
      }
    });

    window.addEventListener('careersUpdated', () => {
      const activePath = (window.location.hash || '').replace(/^#/, '');
      if (activePath === '/careers' || activePath.startsWith('/careers/')) {
        this.render({ scroll: false });
      }
    });
  }

  async render({ scroll = true } = {}) {
    if (!this.container) return;

    document.title = `${t('navCareers')} | Centenary Baptist Church, Secunderabad`;
    this.isLoading = true;
    this.loadError = false;
    this._renderUI();

    if (scroll) window.scrollTo(0, 0);

    try {
      const res = await fetch(`${API_BASE}/careers`, { cache: 'no-store' });
      if (!res.ok) throw new Error('Failed to load jobs');
      const data = await res.json();
      this.jobs = Array.isArray(data) ? data.filter(j => j.is_active !== false) : [];
    } catch {
      this.loadError = true;
      this.jobs = [];
    } finally {
      this.isLoading = false;
      this._renderUI();
    }
  }

  getFilteredJobs() {
    const q = this.searchQuery.trim().toLowerCase();
    return this.jobs.filter(job => {
      if (this.selectedCategory !== 'All' && job.category !== this.selectedCategory) {
        return false;
      }
      if (this.selectedType !== 'All' && job.job_type !== this.selectedType) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        job.title,
        job.company,
        job.category,
        job.location,
        job.skills,
        job.experience,
        job.description
      ].filter(Boolean).join(' ').toLowerCase();
      return haystack.includes(q);
    });
  }

  openModal(jobId) {
    const job = this.jobs.find(j => String(j.id) === String(jobId));
    if (!job) return;
    this.activeJob = job;

    const modal = document.getElementById('careers-detail-modal');
    const body = document.getElementById('careers-modal-body');
    if (!modal || !body) return;

    const skills = parseSkills(job.skills);
    const safeTitle = escapeHtml(job.title);
    const safeCompany = escapeHtml(job.company);
    const safeUrl = safeHttpUrl(job.apply_url);
    const safeEmail = job.apply_email ? String(job.apply_email).trim() : '';
    const rawPhone = job.apply_phone ? String(job.apply_phone).trim() : '';
    const phoneDigits = rawPhone.replace(/[^0-9]/g, '');
    const waDigits = phoneDigits.length === 10 ? `91${phoneDigits}` : phoneDigits;

    const descHtml = escapeHtml(job.description || '').replace(/\n/g, '<br>');

    const applyButtons = [];
    if (safeUrl) {
      applyButtons.push(`
        <a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" class="careers-apply-btn careers-apply-btn-primary">
          ${escapeHtml(t('careersApplyOnline'))}
        </a>
      `);
    }
    if (safeEmail) {
      const mailSubject = encodeURIComponent(`Application for ${job.title} (${job.company}) - CBC Careers`);
      applyButtons.push(`
        <a href="mailto:${encodeURIComponent(safeEmail)}?subject=${mailSubject}" class="careers-apply-btn careers-apply-btn-email">
          ✉ ${escapeHtml(t('careersApplyEmail'))}
        </a>
      `);
    }
    if (phoneDigits.length >= 10) {
      const waText = encodeURIComponent(`Hello, I am reaching out regarding the ${job.title} opening at ${job.company} listed on Centenary Baptist Church Careers.`);
      applyButtons.push(`
        <a href="https://wa.me/${waDigits}?text=${waText}" target="_blank" rel="noopener noreferrer" class="careers-apply-btn careers-apply-btn-wa">
          💬 ${escapeHtml(t('careersApplyWhatsApp'))}
        </a>
      `);
    }
    if (rawPhone) {
      applyButtons.push(`
        <a href="tel:${encodeURIComponent(rawPhone)}" class="careers-apply-btn careers-apply-btn-call">
          📞 ${escapeHtml(t('careersCallContact'))}
        </a>
      `);
    }

    body.innerHTML = `
      <div class="career-card-badges">
        <span class="career-badge-cat">${escapeHtml(job.category || 'IT & Software')}</span>
        ${job.work_mode ? `<span class="career-badge-mode">${escapeHtml(job.work_mode)}</span>` : ''}
      </div>
      <h2 class="careers-modal-title">${safeTitle}</h2>
      <div class="careers-modal-company">${safeCompany}</div>

      <div class="careers-modal-meta">
        <span><strong>Location:</strong> ${escapeHtml(job.location || 'Hyderabad / Secunderabad')}</span>
        <span><strong>Type:</strong> ${escapeHtml(job.job_type || 'Full-Time')}</span>
        ${job.experience ? `<span><strong>Experience:</strong> ${escapeHtml(job.experience)}</span>` : ''}
        ${job.salary_range ? `<span><strong>Compensation:</strong> ${escapeHtml(job.salary_range)}</span>` : ''}
        ${job.deadline ? `<span><strong>Apply By:</strong> ${escapeHtml(formatDateLabel(job.deadline))}</span>` : ''}
      </div>

      ${skills.length ? `
        <div class="careers-modal-section-label">Key Skills</div>
        <div class="career-skills-row">
          ${skills.map(s => `<span class="career-skill-chip">${escapeHtml(s)}</span>`).join('')}
        </div>
      ` : ''}

      <div class="careers-modal-section-label">Job Description &amp; Requirements</div>
      <div class="careers-modal-description">${descHtml}</div>

      ${job.referred_by ? `
        <div class="careers-modal-referred">
          <strong>Shared / Referred By:</strong> ${escapeHtml(job.referred_by)}
        </div>
      ` : ''}

      <div class="careers-modal-apply-box">
        <div class="careers-modal-section-label" style="margin-top:0;">How to Apply</div>
        <div class="careers-apply-actions">
          ${applyButtons.length ? applyButtons.join('') : '<span style="color:#64748b;font-size:14px;">Please contact the church office for application details.</span>'}
        </div>
        ${(safeEmail || rawPhone) ? `
          <div class="careers-apply-details-note">
            ${safeEmail ? `<span><strong>Email:</strong> ${escapeHtml(safeEmail)}</span>` : ''}
            ${rawPhone ? `<span><strong>Phone / WhatsApp:</strong> ${escapeHtml(rawPhone)}</span>` : ''}
          </div>
        ` : ''}
      </div>
    `;

    modal.classList.add('open');
    document.addEventListener('keydown', this._onKeyDown);
  }

  closeModal() {
    this.activeJob = null;
    document.getElementById('careers-detail-modal')?.classList.remove('open');
    document.removeEventListener('keydown', this._onKeyDown);
  }

  _renderUI() {
    if (!this.container) return;

    const filtered = this.getFilteredJobs();
    const categoryPillsHTML = CATEGORIES.map(cat => {
      const label = cat === 'All' ? t('careersAllCategories') : cat;
      const isActive = this.selectedCategory === cat;
      return `<button type="button" class="careers-pill${isActive ? ' active' : ''}" data-category="${escapeHtml(cat)}">${escapeHtml(label)}</button>`;
    }).join('');

    const typeOptionsHTML = JOB_TYPES.map(type => {
      const label = type === 'All' ? t('careersAllTypes') : type;
      return `<option value="${escapeHtml(type)}"${this.selectedType === type ? ' selected' : ''}>${escapeHtml(label)}</option>`;
    }).join('');

    let bodyHTML = '';
    if (this.isLoading) {
      bodyHTML = `
        <div class="careers-grid">
          ${[1, 2, 3, 4].map(() => `
            <div class="career-card" style="min-height:220px;">
              <div class="skel-block" style="height:20px;width:35%;"></div>
              <div class="skel-block" style="height:24px;width:75%;"></div>
              <div class="skel-block" style="height:16px;width:55%;"></div>
              <div class="skel-block" style="height:40px;width:100%;"></div>
            </div>
          `).join('')}
        </div>
      `;
    } else if (this.loadError) {
      bodyHTML = `
        <div class="careers-state-box">
          <h3>Unable to Load Job Openings</h3>
          <p>We couldn't reach the server right now. Please try again in a moment.</p>
          <button type="button" id="careers-retry-btn" class="careers-reset-btn">Try Again</button>
        </div>
      `;
    } else if (this.jobs.length === 0) {
      bodyHTML = `
        <div class="careers-state-box">
          <h3>${escapeHtml(t('careersEmptyTitle'))}</h3>
          <p>${escapeHtml(t('careersEmptySub'))}</p>
        </div>
      `;
    } else if (filtered.length === 0) {
      bodyHTML = `
        <div class="careers-state-box">
          <h3>${escapeHtml(t('careersNoMatch'))}</h3>
          <p>Try clearing your search or choosing another category.</p>
          <button type="button" id="careers-clear-filters" class="careers-reset-btn">Clear Filters</button>
        </div>
      `;
    } else {
      bodyHTML = `
        <div class="careers-grid">
          ${filtered.map(job => {
            const skills = parseSkills(job.skills);
            const shownSkills = skills.slice(0, 5);
            const extraCount = Math.max(0, skills.length - 5);
            const postedText = formatDateLabel(job.created_at);
            const deadlineText = formatDateLabel(job.deadline);

            return `
              <article class="career-card">
                <div class="career-card-badges">
                  <span class="career-badge-cat">${escapeHtml(job.category || 'IT & Software')}</span>
                  ${job.work_mode ? `<span class="career-badge-mode">${escapeHtml(job.work_mode)}</span>` : ''}
                </div>

                <div>
                  <h2 class="career-card-title">
                    <button type="button" class="career-card-title-btn" data-open-job="${escapeHtml(job.id)}">${escapeHtml(job.title)}</button>
                  </h2>
                  <div class="career-card-company">${escapeHtml(job.company)}</div>
                </div>

                <div class="career-meta-row">
                  <span class="career-meta-item">📍 ${escapeHtml(job.location || 'Hyderabad')}</span>
                  <span class="career-meta-item">💼 ${escapeHtml(job.job_type || 'Full-Time')}</span>
                  ${job.experience ? `<span class="career-meta-item">⏱ ${escapeHtml(job.experience)}</span>` : ''}
                  ${job.salary_range ? `<span class="career-meta-item">💰 ${escapeHtml(job.salary_range)}</span>` : ''}
                </div>

                ${shownSkills.length ? `
                  <div class="career-skills-row">
                    ${shownSkills.map(s => `<span class="career-skill-chip">${escapeHtml(s)}</span>`).join('')}
                    ${extraCount > 0 ? `<span class="career-skill-chip career-skill-more">+${extraCount}</span>` : ''}
                  </div>
                ` : ''}

                <p class="career-card-desc">${escapeHtml(job.description || '')}</p>

                <div class="career-card-footer">
                  <div class="career-dates">
                    ${postedText ? `<span>Posted ${escapeHtml(postedText)}</span>` : ''}
                    ${deadlineText ? `<span class="career-deadline">Apply by ${escapeHtml(deadlineText)}</span>` : ''}
                  </div>
                  <button type="button" class="career-apply-trigger" data-open-job="${escapeHtml(job.id)}">
                    ${escapeHtml(t('careersViewApply'))}
                  </button>
                </div>
              </article>
            `;
          }).join('')}
        </div>
      `;
    }

    this.container.innerHTML = `
      <div class="careers-page-wrapper">
        <section class="careers-hero">
          <div class="careers-hero-inner">
            <div class="careers-eyebrow">${escapeHtml(t('careersEyebrow'))}</div>
            <h1 class="careers-hero-title">${escapeHtml(t('careersHeroTitle'))}</h1>
            <p class="careers-hero-subtitle">${escapeHtml(t('careersHeroSub'))}</p>
          </div>
        </section>

        <div class="careers-main-wrap">
          <div class="careers-toolbar">
            <div class="careers-search-row">
              <div class="careers-search-box">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                <input
                  type="text"
                  id="careers-search-input"
                  class="careers-search-input"
                  value="${escapeHtml(this.searchQuery)}"
                  placeholder="${escapeHtml(t('careersSearchPlaceholder'))}"
                >
              </div>
              <select id="careers-type-select" class="careers-type-select" aria-label="Filter by job type">
                ${typeOptionsHTML}
              </select>
            </div>
            <div class="careers-pills-row">
              <div class="careers-category-pills">
                ${categoryPillsHTML}
              </div>
              <div class="careers-count-badge">${filtered.length} ${filtered.length === 1 ? 'Opening' : 'Openings'}</div>
            </div>
          </div>

          <div id="careers-results-area">${bodyHTML}</div>
        </div>
      </div>

      <div id="careers-detail-modal" class="careers-modal-overlay" role="dialog" aria-modal="true" aria-label="Job details">
        <div class="careers-modal-panel">
          <button type="button" id="careers-modal-close" class="careers-modal-close" aria-label="Close">&times;</button>
          <div id="careers-modal-body"></div>
        </div>
      </div>
    `;

    this._bindEvents();
  }

  _bindEvents() {
    const searchInput = document.getElementById('careers-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        const cursorPos = e.target.selectionStart;
        this.searchQuery = e.target.value;
        this._renderUI();
        const nextInput = document.getElementById('careers-search-input');
        if (nextInput) {
          nextInput.focus();
          if (typeof cursorPos === 'number') {
            nextInput.setSelectionRange(cursorPos, cursorPos);
          }
        }
      });
    }

    document.getElementById('careers-type-select')?.addEventListener('change', (e) => {
      this.selectedType = e.target.value;
      this._renderUI();
    });

    this.container.querySelectorAll('.careers-pill[data-category]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.selectedCategory = btn.dataset.category;
        this._renderUI();
      });
    });

    this.container.querySelectorAll('[data-open-job]').forEach(btn => {
      btn.addEventListener('click', () => this.openModal(btn.dataset.openJob));
    });

    document.getElementById('careers-clear-filters')?.addEventListener('click', () => {
      this.searchQuery = '';
      this.selectedCategory = 'All';
      this.selectedType = 'All';
      this._renderUI();
    });

    document.getElementById('careers-retry-btn')?.addEventListener('click', () => {
      this.render({ scroll: false });
    });

    document.getElementById('careers-modal-close')?.addEventListener('click', () => this.closeModal());
    document.getElementById('careers-detail-modal')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) this.closeModal();
    });
  }
}
