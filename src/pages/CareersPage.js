import './CareersPage.css';
import { API_BASE } from '../apiConfig.js';
import { t } from '../i18n.js';
import { escapeHtml } from '../services/leadershipService.js';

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

export class CareersPage {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.jobs = [];
    this.isLoading = true;
    this.loadError = false;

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
      const activePath = (window.location.hash || '').replace(/^#/, '');
      if (activePath === '/careers' || activePath.startsWith('/careers/')) {
        this._renderUI();
      }
    }
  }

  _renderUI() {
    if (!this.container) return;

    let bodyHTML = '';
    if (this.isLoading) {
      bodyHTML = `
        <div class="careers-grid">
          ${[1, 2].map(() => `
            <div class="career-card" style="min-height:160px;">
              <div class="skel-block" style="height:24px;width:70%;"></div>
              <div class="skel-block" style="height:16px;width:45%;"></div>
              <div class="skel-block" style="height:36px;width:50%;margin-top:auto;"></div>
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
    } else {
      bodyHTML = `
        <div class="careers-grid">
          ${this.jobs.map(job => {
            const safeUrl = safeHttpUrl(job.apply_url);
            const postedText = formatDateLabel(job.created_at);
            const descHtml = job.description
              ? `<p class="career-card-desc">${escapeHtml(job.description).replace(/\n/g, '<br>')}</p>`
              : '';

            return `
              <article class="career-card">
                <div class="career-card-top">
                  <div>
                    <h2 class="career-card-title">${escapeHtml(job.title)}</h2>
                    ${job.company ? `<div class="career-card-company">${escapeHtml(job.company)}</div>` : ''}
                  </div>
                  ${postedText ? `<span class="career-posted-date">${escapeHtml(postedText)}</span>` : ''}
                </div>

                ${descHtml}

                <div class="career-card-footer">
                  ${safeUrl ? `
                    <a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" class="career-link-btn">
                      ${escapeHtml(t('careersOpenLink'))}
                    </a>
                  ` : ''}
                  <a href="#/visit/contact" class="career-secretary-link">
                    ${escapeHtml(t('careersContactOfficeBtn'))}
                  </a>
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
          <div class="careers-secretary-banner">
            <div class="careers-secretary-text">
              <span class="careers-secretary-icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
              </span>
              <span>${escapeHtml(t('careersContactSecretary'))}</span>
            </div>
            <a href="#/visit/contact" class="careers-secretary-btn">${escapeHtml(t('careersContactOfficeBtn'))}</a>
          </div>

          <div id="careers-results-area">${bodyHTML}</div>
        </div>
      </div>
    `;

    document.getElementById('careers-retry-btn')?.addEventListener('click', () => {
      this.render({ scroll: false });
    });
  }
}
