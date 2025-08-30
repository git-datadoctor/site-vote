# SiteVote Browser Extension

A browser extension that displays trust scores and voting data for websites from the SiteVote platform.

## Features

- **Trust Indicator**: Shows trust scores for websites in real-time
- **Vote Integration**: Direct links to vote on websites
- **Community Badges**: Displays community-verified badges
- **Flagged Content**: Highlights potentially problematic websites
- **Settings Management**: Easy API key configuration

## Installation

### Chrome
1. Download or clone this repository
2. Open Chrome and go to `chrome://extensions/`
3. Enable "Developer mode" in the top right
4. Click "Load unpacked" and select the `browser-extension` folder
5. The extension should now be installed

### Firefox
1. Download or clone this repository
2. Open Firefox and go to `about:debugging`
3. Click "This Firefox" in the left sidebar
4. Click "Load Temporary Add-on"
5. Select the `manifest.json` file from the `browser-extension` folder
6. The extension should now be installed

## Setup

1. **Get an API Key**: Register at [SiteVote](https://sitevote.com) to get an API key
2. **Configure Extension**:
   - Click the SiteVote extension icon in your browser toolbar
   - Enter your API key in the settings
   - Click "Save Settings"

## Usage

1. **Automatic Detection**: The extension automatically detects when you're on a website with trust data
2. **Trust Indicator**: A small widget appears in the top-right corner showing:
   - Trust score
   - Number of votes
   - Community badges
   - Any flags or warnings
3. **Interact**: Click "Vote on SiteVote" to go to the voting page

## Development

### File Structure
```
browser-extension/
├── manifest.json          # Extension manifest
├── popup.html            # Settings popup
├── popup.js              # Popup functionality
├── content.js            # Content script for trust indicators
├── background.js         # Background service worker
├── content.css           # Styles for trust indicator
├── icons/                # Extension icons
└── README.md            # This file
```

### Building for Production

1. **Icons**: Add the following icon files to the `icons/` directory:
   - `icon16.png` (16x16)
   - `icon32.png` (32x32)
   - `icon48.png` (48x48)
   - `icon128.png` (128x128)

2. **Testing**: Test the extension on various websites to ensure proper functionality

3. **Publishing**:
   - **Chrome**: Submit to Chrome Web Store
   - **Firefox**: Submit to Firefox Add-ons

## API Integration

The extension integrates with the SiteVote API:

- **Base URL**: `https://api.sitevote.com/api`
- **Authentication**: API key in `X-API-Key` header
- **Endpoints**:
  - `GET /trust/websites/search?url={domain}` - Get trust data for a domain

## Permissions

The extension requires the following permissions:
- `activeTab`: To access the current tab's URL
- `storage`: To store API key settings
- `https://*/*` and `http://*/*`: To fetch trust data from any website

## Troubleshooting

### Extension not showing trust indicator
- Ensure you have a valid API key configured
- Check that the website has trust data on SiteVote
- Try refreshing the page

### API errors
- Verify your API key is correct
- Check your internet connection
- Ensure the SiteVote API is accessible

### Permission issues
- Reinstall the extension if permissions seem incorrect
- Check browser settings for extension permissions

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - see LICENSE file for details
