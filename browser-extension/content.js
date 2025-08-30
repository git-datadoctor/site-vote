// SiteVote Trust Indicator Content Script

class TrustIndicator {
  constructor() {
    this.apiUrl = 'https://api.sitevote.com/api/trust';
    this.apiKey = null;
    this.currentDomain = window.location.hostname;
    this.trustData = null;

    this.init();
  }

  async init() {
    // Load API key from storage
    const result = await chrome.storage.sync.get(['apiKey']);
    this.apiKey = result.apiKey;

    if (this.apiKey) {
      await this.fetchTrustData();
      this.injectIndicator();
    } else {
      console.log('SiteVote: No API key configured');
    }
  }

  async fetchTrustData() {
    try {
      const response = await fetch(`${this.apiUrl}/websites/search?url=${encodeURIComponent(this.currentDomain)}`, {
        headers: {
          'X-API-Key': this.apiKey,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        this.trustData = data.website;
      } else {
        console.log('SiteVote: Failed to fetch trust data', response.status);
      }
    } catch (error) {
      console.error('SiteVote: Error fetching trust data', error);
    }
  }

  injectIndicator() {
    if (!this.trustData) {
      return;
    }

    // Create trust indicator element
    const indicator = document.createElement('div');
    indicator.id = 'sitevote-trust-indicator';
    indicator.innerHTML = `
      <div class="sitevote-indicator-content">
        <div class="sitevote-header">
          <img src="${chrome.runtime.getURL('icons/icon16.png')}" alt="SiteVote" class="sitevote-icon">
          <span class="sitevote-title">SiteVote Trust Score</span>
        </div>
        <div class="sitevote-score">
          <div class="sitevote-score-value">${this.trustData.trustScore || 0}</div>
          <div class="sitevote-score-label">Trust Score</div>
        </div>
        <div class="sitevote-details">
          <div class="sitevote-detail">
            <span class="sitevote-label">Votes:</span>
            <span class="sitevote-value">${this.trustData.voteCount || 0}</span>
          </div>
          ${this.trustData.communityBadge ? `
            <div class="sitevote-detail">
              <span class="sitevote-label">Badge:</span>
              <span class="sitevote-value sitevote-badge">${this.trustData.communityBadge}</span>
            </div>
          ` : ''}
          ${this.trustData.isFlagged ? `
            <div class="sitevote-detail sitevote-warning">
              <span class="sitevote-label">⚠️ Flagged:</span>
              <span class="sitevote-value">${this.trustData.flagCount} reports</span>
            </div>
          ` : ''}
        </div>
        <div class="sitevote-actions">
          <button class="sitevote-btn sitevote-vote-btn" onclick="window.open('https://sitevote.com/vote?url=${encodeURIComponent(this.currentDomain)}', '_blank')">
            Vote on SiteVote
          </button>
        </div>
      </div>
    `;

    // Inject CSS
    const style = document.createElement('style');
    style.textContent = `
      #sitevote-trust-indicator {
        position: fixed;
        top: 20px;
        right: 20px;
        width: 280px;
        background: white;
        border: 1px solid #e1e5e9;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        z-index: 10000;
        font-size: 14px;
      }

      .sitevote-indicator-content {
        padding: 16px;
      }

      .sitevote-header {
        display: flex;
        align-items: center;
        margin-bottom: 12px;
      }

      .sitevote-icon {
        width: 20px;
        height: 20px;
        margin-right: 8px;
      }

      .sitevote-title {
        font-weight: 600;
        color: #1a1a1a;
      }

      .sitevote-score {
        text-align: center;
        margin-bottom: 12px;
      }

      .sitevote-score-value {
        font-size: 24px;
        font-weight: bold;
        color: #2563eb;
        margin-bottom: 4px;
      }

      .sitevote-score-label {
        font-size: 12px;
        color: #6b7280;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }

      .sitevote-details {
        margin-bottom: 12px;
      }

      .sitevote-detail {
        display: flex;
        justify-content: space-between;
        margin-bottom: 4px;
      }

      .sitevote-label {
        color: #6b7280;
        font-weight: 500;
      }

      .sitevote-value {
        color: #1a1a1a;
        font-weight: 600;
      }

      .sitevote-badge {
        background: #dbeafe;
        color: #1e40af;
        padding: 2px 6px;
        border-radius: 4px;
        font-size: 12px;
      }

      .sitevote-warning {
        color: #dc2626;
      }

      .sitevote-actions {
        border-top: 1px solid #e1e5e9;
        padding-top: 12px;
      }

      .sitevote-btn {
        width: 100%;
        padding: 8px 16px;
        border: none;
        border-radius: 6px;
        font-weight: 600;
        cursor: pointer;
        transition: background-color 0.2s;
      }

      .sitevote-vote-btn {
        background: #2563eb;
        color: white;
      }

      .sitevote-vote-btn:hover {
        background: #1d4ed8;
      }
    `;

    document.head.appendChild(style);
    document.body.appendChild(indicator);

    // Add close button
    const closeBtn = document.createElement('button');
    closeBtn.innerHTML = '×';
    closeBtn.style.cssText = `
      position: absolute;
      top: 8px;
      right: 8px;
      background: none;
      border: none;
      font-size: 20px;
      cursor: pointer;
      color: #6b7280;
      line-height: 1;
    `;
    closeBtn.onclick = () => indicator.remove();
    indicator.appendChild(closeBtn);
  }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new TrustIndicator());
} else {
  new TrustIndicator();
}
