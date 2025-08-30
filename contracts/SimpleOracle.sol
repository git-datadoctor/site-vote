 // SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/Ownable.sol";

contract SimpleOracle is Ownable {
    struct WebsiteData {
        uint256 alexaRank;
        uint256 trustScore;
        bool hasHttps;
        uint256 uptimePercentage;
        uint256 backlinkCount;
        uint256 lastUpdated;
        bool isValid;
    }

    mapping(string => WebsiteData) public websiteData;

    event DataUpdated(string indexed url, uint256 alexaRank, uint256 trustScore);

    /**
     * @dev Update data for a website (called by oracle provider)
     * @param url The website URL
     * @param alexaRank The Alexa rank
     * @param trustScore The trust score (0-100)
     * @param hasHttps Whether the site has HTTPS
     * @param uptimePercentage Uptime percentage (0-100)
     * @param backlinkCount Number of backlinks
     */
    function updateWebsiteData(
        string memory url,
        uint256 alexaRank,
        uint256 trustScore,
        bool hasHttps,
        uint256 uptimePercentage,
        uint256 backlinkCount
    ) external onlyOwner {
        require(bytes(url).length > 0, "URL cannot be empty");
        require(trustScore <= 100, "Trust score must be 0-100");
        require(uptimePercentage <= 100, "Uptime must be 0-100");

        websiteData[url] = WebsiteData({
            alexaRank: alexaRank,
            trustScore: trustScore,
            hasHttps: hasHttps,
            uptimePercentage: uptimePercentage,
            backlinkCount: backlinkCount,
            lastUpdated: block.timestamp,
            isValid: true
        });

        emit DataUpdated(url, alexaRank, trustScore);
    }

    /**
     * @dev Get data for a website
     * @param url The website URL
     */
    function getWebsiteData(string memory url) external view returns (
        uint256 alexaRank,
        uint256 trustScore,
        bool hasHttps,
        uint256 uptimePercentage,
        uint256 backlinkCount,
        uint256 lastUpdated,
        bool isValid
    ) {
        WebsiteData memory data = websiteData[url];
        return (data.alexaRank, data.trustScore, data.hasHttps, data.uptimePercentage, data.backlinkCount, data.lastUpdated, data.isValid);
    }

    /**
     * @dev Check if data is recent (within 30 days)
     * @param url The website URL
     */
    function isDataRecent(string memory url) external view returns (bool) {
        WebsiteData memory data = websiteData[url];
        if (!data.isValid) return false;
        return (block.timestamp - data.lastUpdated) <= 30 days;
    }

    /**
     * @dev Batch update multiple websites
     * @param urls Array of URLs
     * @param alexaRanks Array of Alexa ranks
     * @param trustScores Array of trust scores
     */
    function batchUpdateData(
        string[] memory urls,
        uint256[] memory alexaRanks,
        uint256[] memory trustScores
    ) external onlyOwner {
        require(urls.length == alexaRanks.length && alexaRanks.length == trustScores.length, "Array lengths mismatch");

        for (uint256 i = 0; i < urls.length; i++) {
            this.updateWebsiteData(urls[i], alexaRanks[i], trustScores[i]);
        }
    }
}
