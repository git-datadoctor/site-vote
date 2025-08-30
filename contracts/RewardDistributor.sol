// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "./NFT.sol";

interface IVoting {
    function currentRound() external view returns (uint256);
    function getTopWebsites(uint256 _limit) external view returns (uint256[] memory, uint256[] memory);
    function getVotes(uint256 _websiteId) external view returns (Vote[] memory);
}

struct Vote {
    address voter;
    uint256 amount;
    uint256 timestamp;
}

contract RewardDistributor is Ownable {
    IERC20 public voteToken;
    IVoting public votingContract;
    AchievementNFT public nftContract;

    uint256 public rewardAmountPerRound;
    uint256 public currentRound;

    mapping(uint256 => bool) public rewardsDistributed; // round => distributed

    event RewardDistributed(address indexed voter, uint256 amount, uint256 round);
    event NFTRewardMinted(address indexed recipient, uint256 tokenId, string achievementName);

    constructor(address _voteToken, address _votingContract, uint256 _rewardAmountPerRound) {
        require(_voteToken != address(0), "Invalid token address");
        require(_votingContract != address(0), "Invalid voting contract address");
        voteToken = IERC20(_voteToken);
        votingContract = IVoting(_votingContract);
        rewardAmountPerRound = _rewardAmountPerRound;
        currentRound = votingContract.currentRound();
    }

    /**
     * @dev Distribute rewards to top voters of the round
     * @param round The round number to distribute rewards for
     * @param topLimit Number of top websites to consider for rewards
     */
    function distributeRewards(uint256 round, uint256 topLimit) external onlyOwner {
        require(!rewardsDistributed[round], "Rewards already distributed for this round");
        require(round <= votingContract.currentRound(), "Round not ended yet");

        (uint256[] memory topWebsiteIds, ) = votingContract.getTopWebsites(topLimit);

        // Calculate total votes across all top websites
        uint256 totalVotesAcrossAll = 0;
        for (uint256 i = 0; i < topWebsiteIds.length; i++) {
            (, uint256[] memory amounts) = getVotesForWebsite(topWebsiteIds[i]);
            for (uint256 j = 0; j < amounts.length; j++) {
                totalVotesAcrossAll += amounts[j];
            }
        }

        uint256 totalReward = rewardAmountPerRound;

        // Distribute rewards proportionally across all voters
        for (uint256 i = 0; i < topWebsiteIds.length; i++) {
            uint256 websiteId = topWebsiteIds[i];
            (address[] memory voters, uint256[] memory amounts) = getVotesForWebsite(websiteId);

            // Distribute reward proportionally to voters based on total votes
            for (uint256 j = 0; j < voters.length; j++) {
                if (totalVotesAcrossAll > 0) {
                    uint256 voterReward = (amounts[j] * totalReward) / totalVotesAcrossAll;
                    if (voterReward > 0) {
                        voteToken.transfer(voters[j], voterReward);
                        emit RewardDistributed(voters[j], voterReward, round);
                    }
                }
            }
        }

        rewardsDistributed[round] = true;
        currentRound = round + 1;
    }

    /**
     * @dev Helper function to get votes for a website from Voting contract
     * @param websiteId The website ID
     */
    function getVotesForWebsite(uint256 websiteId) internal view returns (address[] memory, uint256[] memory) {
        Vote[] memory votes = votingContract.getVotes(websiteId);
        address[] memory voters = new address[](votes.length);
        uint256[] memory amounts = new uint256[](votes.length);

        for (uint256 i = 0; i < votes.length; i++) {
            voters[i] = votes[i].voter;
            amounts[i] = votes[i].amount;
        }

        return (voters, amounts);
    }

    /**
     * @dev Update reward amount per round
     * @param amount New reward amount
     */
    function setRewardAmountPerRound(uint256 amount) external onlyOwner {
        rewardAmountPerRound = amount;
    }

    /**
     * @dev Update voting contract address
     * @param _votingContract New voting contract address
     */
    function setVotingContract(address _votingContract) external onlyOwner {
        require(_votingContract != address(0), "Invalid voting contract address");
        votingContract = IVoting(_votingContract);
    }

    /**
     * @dev Withdraw tokens from contract
     * @param to Recipient address
     * @param amount Amount to withdraw
     */
    function withdrawTokens(address to, uint256 amount) external onlyOwner {
        require(to != address(0), "Invalid recipient");
        voteToken.transfer(to, amount);
    }

    // ============ NFT REWARDS ============

    /**
     * @dev Set the NFT contract address
     * @param _nftContract Address of the NFT contract
     */
    function setNFTContract(address _nftContract) external onlyOwner {
        require(_nftContract != address(0), "Invalid NFT contract address");
        nftContract = AchievementNFT(_nftContract);
    }

    /**
     * @dev Mint NFT reward for a voter
     * @param _recipient Address to receive the NFT
     * @param _achievementName Name of the achievement
     */
    function mintNFTReward(address _recipient, string memory _achievementName) external onlyOwner {
        require(address(nftContract) != address(0), "NFT contract not set");
        require(_recipient != address(0), "Invalid recipient address");

        nftContract.mintAchievement(_recipient, _achievementName);
        emit NFTRewardMinted(_recipient, nftContract.getUserNFTCount(_recipient) - 1, _achievementName);
    }

    /**
     * @dev Enhanced reward distribution with NFT rewards
     * @param round The round number to distribute rewards for
     * @param topLimit Number of top websites to consider for rewards
     */
    function distributeRewardsWithNFT(uint256 round, uint256 topLimit) external onlyOwner {
        require(!rewardsDistributed[round], "Rewards already distributed for this round");
        require(round <= votingContract.currentRound(), "Round not ended yet");

        (uint256[] memory topWebsiteIds, ) = votingContract.getTopWebsites(topLimit);

        // Calculate total votes across all top websites
        uint256 totalVotesAcrossAll = 0;
        for (uint256 i = 0; i < topWebsiteIds.length; i++) {
            (, uint256[] memory amounts) = getVotesForWebsite(topWebsiteIds[i]);
            for (uint256 j = 0; j < amounts.length; j++) {
                totalVotesAcrossAll += amounts[j];
            }
        }

        uint256 totalReward = rewardAmountPerRound;

        // Distribute rewards proportionally across all voters
        for (uint256 i = 0; i < topWebsiteIds.length; i++) {
            uint256 websiteId = topWebsiteIds[i];
            (address[] memory voters, uint256[] memory amounts) = getVotesForWebsite(websiteId);

            // Distribute reward proportionally to voters based on total votes
            for (uint256 j = 0; j < voters.length; j++) {
                if (totalVotesAcrossAll > 0) {
                    uint256 voterReward = (amounts[j] * totalReward) / totalVotesAcrossAll;
                    if (voterReward > 0) {
                        voteToken.transfer(voters[j], voterReward);
                        emit RewardDistributed(voters[j], voterReward, round);

                        // Mint NFT for top voters (simplified - mint for all in this example)
                        if (address(nftContract) != address(0)) {
                            nftContract.mintAchievement(voters[j], "Top Voter");
                            emit NFTRewardMinted(voters[j], nftContract.getUserNFTCount(voters[j]) - 1, "Top Voter");
                        }
                    }
                }
            }
        }

        rewardsDistributed[round] = true;
        currentRound = round + 1;
    }
}
