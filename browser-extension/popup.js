// SiteVote Extension Popup Script

document.addEventListener('DOMContentLoaded', function() {
  const apiKeyInput = document.getElementById('apiKey');
  const saveBtn = document.getElementById('saveBtn');
  const clearBtn = document.getElementById('clearBtn');
  const statusDiv = document.getElementById('status');
  const currentSiteDiv = document.getElementById('currentSite');
  const currentDomainSpan = document.getElementById('currentDomain');
  const currentTrustScoreP = document.getElementById('currentTrustScore');

  // Load saved API key
  chrome.storage.sync.get(['apiKey'], function(result) {
    if (result.apiKey) {
      apiKeyInput.value = result.apiKey;
    }
  });

  // Get current tab information
  chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
    if (tabs[0]) {
      const url = new URL(tabs[0].url);
      currentDomainSpan.textContent = url.hostname;
      currentSiteDiv.classList.remove('hidden');

      // Load trust data for current site
      loadCurrentSiteTrust(url.hostname);
    }
  });

  // Save settings
  saveBtn.addEventListener('click', function(e) {
    e.preventDefault();

    const apiKey = apiKeyInput.value.trim();

    if (!apiKey) {
      showStatus('Please enter an API key', 'error');
      return;
    }

    chrome.storage.sync.set({ apiKey: apiKey }, function() {
      showStatus('Settings saved successfully!', 'success');

      // Reload current tab to apply changes
      chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
        if (tabs[0]) {
          chrome.tabs.reload(tabs[0].id);
        }
      });
    });
  });

  // Clear settings
  clearBtn.addEventListener('click', function() {
    chrome.storage.sync.remove(['apiKey'], function() {
      apiKeyInput.value = '';
      showStatus('Settings cleared', 'info');

      // Reload current tab to remove indicator
      chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
        if (tabs[0]) {
          chrome.tabs.reload(tabs[0].id);
        }
      });
    });
  });

  function showStatus(message, type) {
    statusDiv.textContent = message;
    statusDiv.className = `status ${type}`;
    statusDiv.classList.remove('hidden');

    // Hide status after 3 seconds
    setTimeout(() => {
      statusDiv.classList.add('hidden');
    }, 3000);
  }

  async function loadCurrentSiteTrust(domain) {
    try {
      const result = await chrome.storage.sync.get(['apiKey']);
      const apiKey = result.apiKey;

      if (!apiKey) {
        currentTrustScoreP.textContent = 'No API key configured';
        return;
      }

      // Fetch trust data from API
      const response = await fetch(`https://api.sitevote.com/api/trust/websites/search?url=${encodeURIComponent(domain)}`, {
        headers: {
          'X-API-Key': apiKey,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.website) {
          currentTrustScoreP.textContent = `Trust Score: ${data.website.trustScore || 0}`;
        } else {
          currentTrustScoreP.textContent = 'No trust data available';
        }
      } else {
        currentTrustScoreP.textContent = 'Failed to load trust data';
      }
    } catch (error) {
      console.error('Error loading trust data:', error);
      currentTrustScoreP.textContent = 'Error loading trust data';
    }
  }
});
