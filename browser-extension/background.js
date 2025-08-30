// SiteVote Extension Background Script

// Handle extension installation
chrome.runtime.onInstalled.addListener(function(details) {
  if (details.reason === 'install') {
    console.log('SiteVote extension installed');

    // Open welcome page or settings
    chrome.tabs.create({
      url: chrome.runtime.getURL('welcome.html')
    });
  } else if (details.reason === 'update') {
    console.log('SiteVote extension updated');
  }
});

// Handle messages from content scripts
chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
  if (request.action === 'getTrustData') {
    // Handle trust data requests
    getTrustData(request.domain).then(trustData => {
      sendResponse({ trustData });
    }).catch(error => {
      sendResponse({ error: error.message });
    });
    return true; // Keep message channel open for async response
  }
});

// Fetch trust data from API
async function getTrustData(domain) {
  try {
    const result = await chrome.storage.sync.get(['apiKey']);
    const apiKey = result.apiKey;

    if (!apiKey) {
      throw new Error('No API key configured');
    }

    const response = await fetch(`https://api.sitevote.com/api/trust/websites/search?url=${encodeURIComponent(domain)}`, {
      headers: {
        'X-API-Key': apiKey,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error(`API request failed: ${response.status}`);
    }

    const data = await response.json();
    return data.website || null;
  } catch (error) {
    console.error('Error fetching trust data:', error);
    throw error;
  }
}

// Handle context menu clicks (if we add context menu functionality)
chrome.contextMenus?.create({
  title: 'Check SiteVote Trust Score',
  contexts: ['page'],
  onclick: function(info, tab) {
    const url = new URL(tab.url);
    chrome.tabs.sendMessage(tab.id, {
      action: 'showTrustIndicator',
      domain: url.hostname
    });
  }
});

// Periodic cleanup of old data (if needed)
setInterval(() => {
  // Clean up any cached data if necessary
  console.log('SiteVote background cleanup');
}, 3600000); // Run every hour
