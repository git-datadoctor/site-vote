// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";


import "./RewardDistributor.sol";
import "./SimpleOracle.sol";
import "./NFT.sol";

contract Voting is Ownable, ReentrancyGuard {
    struct Website {
        address submitter;
        string url;
        string description;
        uint256 voteCount;
        uint256 creationTime;
        bool isActive;
        bool isFlagged;
        uint256 flagCount;
        string communityBadge;
    }

    struct Vote {
        address voter;
        uint256 amount;
        uint256 timestamp;
    }

    struct VoterReputation {
        uint256 score;
        uint256 totalVotes;
        uint256 accurateVotes;
        bool exists;
    }

    // Events
    event WebsiteSubmitted(uint256 indexed websiteId, address indexed submitter, string url);
    event Voted(uint256 indexed websiteId, address indexed voter, uint256 amount);
    event WebsiteDeactivated(uint256 indexed websiteId);
    event RewardDistributed(address indexed voter, uint256 amount, uint256 round);
    event IdentityAttested(address indexed user);
    event CaptchaVerified(address indexed user, uint256 round);
    event WebsiteFlagged(uint256 indexed websiteId, address indexed flagger);
    event CommunityBadgeAssigned(uint256 indexed websiteId, string badge);
    event VoterReputationUpdated(address indexed voter, uint256 newScore);

    // Constants
    uint256 public constant VOTING_PERIOD = 7 days;
    uint256 public constant MIN_VOTE_AMOUNT = 1 ether;

    // State variables
    uint256 public currentRound;
    uint256 public roundStartTime;
    mapping(uint256 => Website) public websites;
    mapping(uint256 => Vote[]) public websiteVotes;
    mapping(uint256 => mapping(address => uint256)) public userVotesPerWebsite;
    mapping(uint256 => mapping(address => bool)) public hasVoted;
    mapping(uint256 => mapping(address => bool)) public hasVotedInRound; // round => address => voted
    mapping(address => bool) public isAttested; // identity attestation
    mapping(address => VoterReputation) public voterReputations;
    uint256 public websiteCount;

    // Round management
    mapping(uint256 => uint256) public roundEndTime;

    // Token contract address
    address public tokenAddress;

    // Reward distributor contract
    RewardDistributor public rewardDistributor;

    // Oracle contract
    SimpleOracle public oracle;

    // NFT contract for achievements
    AchievementNFT public nftContract;

    // Seasonal competitions
    struct Season {
        string name;
        string theme;
        uint256 startTime;
        uint256 endTime;
        uint256 bonusMultiplier; // e.g., 2x rewards
        bool isActive;
        uint256 totalParticipants;
        uint256 totalVotes;
    }

    mapping(uint256 => Season) public seasons;
    uint256 public seasonCount;
    uint256 public currentSeasonId;

    // Referral system
    mapping(address => address) public referrers; // referee => referrer
    mapping(address => uint256) public referralCount; // referrer => count
    mapping(address => uint256) public referralRewards; // referrer => total rewards earned
    uint256 public referralBonus = 50 * 10**18; // 50 tokens per successful referral

    // User badges
    mapping(address => string[]) public userBadges;
    mapping(string => bool) public badgeExists;

    // Community challenges
    struct Challenge {
        string name;
        string description;
        uint256 startTime;
        uint256 endTime;
        uint256 targetVotes;
        uint256 currentVotes;
        uint256 rewardPool;
        bool isActive;
        address[] participants;
    }

    mapping(uint256 => Challenge) public challenges;
    uint256 public challengeCount;

    modifier onlyActiveRound() {
        require(block.timestamp >= roundStartTime && block.timestamp <= roundEndTime[currentRound], "Not in active voting period");
        _;
    }

    modifier onlyValidWebsite(uint256 _websiteId) {
        require(_websiteId < websiteCount, "Invalid website ID");
        require(websites[_websiteId].isActive, "Website not active");
        _;
    }

    constructor() {
        currentRound = 1;
        roundStartTime = block.timestamp;
        roundEndTime[currentRound] = block.timestamp + VOTING_PERIOD;
    }

    /**
     * @dev Set the token contract address
     * @param _tokenAddress Address of the token contract
     */
    function setTokenAddress(address _tokenAddress) external onlyOwner {
        require(_tokenAddress != address(0), "Invalid token address");
        tokenAddress = _tokenAddress;
    }

    /**
     * @dev Set the reward distributor contract address
     * @param _rewardDistributor Address of the reward distributor contract
     */
    function setRewardDistributor(address _rewardDistributor) external onlyOwner {
        require(_rewardDistributor != address(0), "Invalid reward distributor address");
        rewardDistributor = RewardDistributor(_rewardDistributor);
    }

    /**
     * @dev Set the oracle contract address
     * @param _oracle Address of the oracle contract
     */
    function setOracle(address _oracle) external onlyOwner {
        require(_oracle != address(0), "Invalid oracle address");
        oracle = SimpleOracle(_oracle);
    }

    /**
     * @dev Submit a new website for voting
     * @param _url The website URL
     * @param _description A description of the website
     */
    function submitWebsite(string memory _url, string memory _description) external {
        require(bytes(_url).length > 0, "URL cannot be empty");
        require(bytes(_description).length > 0, "Description cannot be empty");

        uint256 websiteId = websiteCount;
        websites[websiteId] = Website({
            submitter: msg.sender,
            url: _url,
            description: _description,
            voteCount: 0,
            creationTime: block.timestamp,
            isActive: true,
            isFlagged: false,
            flagCount: 0,
            communityBadge: ""
        });

        websiteCount++;
        
        emit WebsiteSubmitted(websiteId, msg.sender, _url);
    }

    /**
     * @dev Vote for a website using tokens
     * @param _websiteId The ID of the website to vote for
     * @param _amount The amount of tokens to vote with
     */
    function vote(uint256 _websiteId, uint256 _amount)
        external
        onlyActiveRound
        onlyValidWebsite(_websiteId)
        nonReentrant
    {
        require(_amount >= MIN_VOTE_AMOUNT, "Vote amount too low");
        require(!hasVoted[_websiteId][msg.sender], "Already voted for this website");
        require(!hasVotedInRound[currentRound][msg.sender], "Already voted in this round");
        require(isAttested[msg.sender], "Identity not attested");
        require(tokenAddress != address(0), "Token address not set");

        // Transfer tokens from user to contract
        IERC20(tokenAddress).transferFrom(msg.sender, address(this), _amount);

        websites[_websiteId].voteCount += _amount;
        websiteVotes[_websiteId].push(Vote({
            voter: msg.sender,
            amount: _amount,
            timestamp: block.timestamp
        }));
        userVotesPerWebsite[_websiteId][msg.sender] = _amount;
        hasVoted[_websiteId][msg.sender] = true;
        hasVotedInRound[currentRound][msg.sender] = true;

        // Update voter reputation
        _updateVoterReputation(msg.sender, true);

        emit Voted(_websiteId, msg.sender, _amount);
    }

    /**
     * @dev Distribute rewards for a round
     * @param round The round number to distribute rewards for
     * @param topLimit Number of top websites to consider for rewards
     */
    function distributeRewards(uint256 round, uint256 topLimit) external onlyOwner {
        require(address(rewardDistributor) != address(0), "Reward distributor not set");
        rewardDistributor.distributeRewards(round, topLimit);
    }

    /**
     * @dev Get website details
     * @param _websiteId The ID of the website
     */
    function getWebsite(uint256 _websiteId) external view returns (
        address submitter,
        string memory url,
        string memory description,
        uint256 voteCount,
        uint256 creationTime,
        bool isActive,
        bool isFlagged,
        uint256 flagCount,
        string memory communityBadge
    ) {
        Website memory website = websites[_websiteId];
        return (
            website.submitter,
            website.url,
            website.description,
            website.voteCount,
            website.creationTime,
            website.isActive,
            website.isFlagged,
            website.flagCount,
            website.communityBadge
        );
    }

    /**
     * @dev Get total number of websites
     */
    function getWebsiteCount() external view returns (uint256) {
        return websiteCount;
    }

    /**
     * @dev Get votes for a specific website
     * @param _websiteId The ID of the website
     */
    function getVotes(uint256 _websiteId) external view returns (Vote[] memory) {
        return websiteVotes[_websiteId];
    }

    /**
     * @dev Get top websites by enhanced scoring (votes + oracle data)
     * @param _limit Number of top websites to return
     */
    function getTopWebsites(uint256 _limit) external view returns (uint256[] memory, uint256[] memory) {
        uint256[] memory websiteIds = new uint256[](_limit);
        uint256[] memory scores = new uint256[](_limit);

        // Calculate enhanced scores for all websites
        uint256[] memory allScores = new uint256[](websiteCount);
        for (uint256 i = 0; i < websiteCount; i++) {
            uint256 baseScore = websites[i].voteCount;

            // Add oracle boost if available
            if (address(oracle) != address(0)) {
                try oracle.getWebsiteData(websites[i].url) returns (
                    uint256 alexaRank,
                    uint256 trustScore,
                    bool hasHttps,
                    uint256 uptimePercentage,
                    uint256 backlinkCount,
                    uint256,
                    bool isValid
                ) {
                    if (isValid && oracle.isDataRecent(websites[i].url)) {
                        // Boost score based on trust score, Alexa rank, HTTPS, uptime, backlinks
                        // Lower Alexa rank = higher traffic = higher boost
                        uint256 oracleBoost = (trustScore * 1000) + (alexaRank > 0 ? (1000000 / alexaRank) : 0) + (hasHttps ? 500 : 0) + (uptimePercentage * 10) + (backlinkCount / 10);
                        baseScore += oracleBoost;
                    }
                } catch {
                    // Oracle call failed, use base score only
                }
            }

            allScores[i] = baseScore;
        }

        // Find top websites by score
        for (uint256 i = 0; i < _limit && i < websiteCount; i++) {
            uint256 maxScore = 0;
            uint256 maxIndex = 0;

            for (uint256 j = 0; j < websiteCount; j++) {
                bool alreadySelected = false;
                for (uint256 k = 0; k < i; k++) {
                    if (websiteIds[k] == j) {
                        alreadySelected = true;
                        break;
                    }
                }

                if (!alreadySelected && allScores[j] > maxScore) {
                    maxScore = allScores[j];
                    maxIndex = j;
                }
            }

            websiteIds[i] = maxIndex;
            scores[i] = maxScore;
        }

        return (websiteIds, scores);
    }

    /**
     * @dev Deactivate a website (admin function)
     * @param _websiteId The ID of the website to deactivate
     */
    function deactivateWebsite(uint256 _websiteId) external onlyOwner onlyValidWebsite(_websiteId) {
        websites[_websiteId].isActive = false;
        emit WebsiteDeactivated(_websiteId);
    }

    /**
     * @dev Start a new voting round
     */
    function startNewRound() external onlyOwner {
        currentRound++;
        roundStartTime = block.timestamp;
        roundEndTime[currentRound] = block.timestamp + VOTING_PERIOD;
        // Note: hasVotedInRound is per round, so no need to reset explicitly
    }

    /**
     * @dev Get current round information
     */
    function getRoundInfo() external view returns (uint256 round, uint256 startTime, uint256 endTime) {
        return (currentRound, roundStartTime, roundEndTime[currentRound]);
    }

    /**
     * @dev Attest user identity (simplified - in production use KYC or proof-of-humanity)
     * @param _user Address to attest
     */
    function attestIdentity(address _user) external onlyOwner {
        require(_user != address(0), "Invalid user address");
        isAttested[_user] = true;
        emit IdentityAttested(_user);
    }

    /**
     * @dev Verify CAPTCHA for user (called by frontend after off-chain verification)
     * @param _user Address to verify
     */
    function verifyCaptcha(address _user) external onlyOwner {
        require(_user != address(0), "Invalid user address");
        // In production, this would be called after successful CAPTCHA verification
        emit CaptchaVerified(_user, currentRound);
    }

    /**
     * @dev Self-attest identity (for testing purposes)
     */
    function selfAttest() external {
        isAttested[msg.sender] = true;
        emit IdentityAttested(msg.sender);
    }

    function flagWebsite(uint256 _websiteId) external onlyValidWebsite(_websiteId) {
        websites[_websiteId].flagCount++;
        if (websites[_websiteId].flagCount >= 3) {
            websites[_websiteId].isFlagged = true;
        }
        emit WebsiteFlagged(_websiteId, msg.sender);
    }

    function assignCommunityBadge(uint256 _websiteId, string memory _badge) external onlyOwner onlyValidWebsite(_websiteId) {
        websites[_websiteId].communityBadge = _badge;
        emit CommunityBadgeAssigned(_websiteId, _badge);
    }

    function _updateVoterReputation(address _voter, bool accurateVote) internal {
        VoterReputation storage reputation = voterReputations[_voter];
        if (!reputation.exists) {
            reputation.exists = true;
            reputation.score = 0;
            reputation.totalVotes = 0;
            reputation.accurateVotes = 0;
        }
        reputation.totalVotes++;
        if (accurateVote) {
            reputation.accurateVotes++;
            reputation.score += 10; // arbitrary increment for accurate vote
        } else {
            if (reputation.score >= 5) {
                reputation.score -= 5; // penalty for inaccurate vote
            } else {
                reputation.score = 0;
            }
        }
        emit VoterReputationUpdated(_voter, reputation.score);
    }

    function getVoterReputation(address _voter) external view returns (uint256 score, uint256 totalVotes, uint256 accurateVotes) {
        VoterReputation memory reputation = voterReputations[_voter];
        return (reputation.score, reputation.totalVotes, reputation.accurateVotes);
    }

    // ============ GAMIFICATION FEATURES ============

    /**
     * @dev Set the NFT contract address
     * @param _nftContract Address of the NFT contract
     */
    function setNFTContract(address _nftContract) external onlyOwner {
        require(_nftContract != address(0), "Invalid NFT contract address");
        nftContract = AchievementNFT(_nftContract);
    }

    // ============ REFERRAL SYSTEM ============

    /**
     * @dev Set referrer for a user
     * @param _referrer Address of the referrer
     */
    function setReferrer(address _referrer) external {
        require(_referrer != address(0), "Invalid referrer address");
        require(_referrer != msg.sender, "Cannot refer yourself");
        require(referrers[msg.sender] == address(0), "Referrer already set");

        referrers[msg.sender] = _referrer;
        referralCount[_referrer]++;
    }

    /**
     * @dev Reward referrer when referee votes
     * @param _referee Address of the referee who voted
     */
    function rewardReferrer(address _referee) internal {
        address referrer = referrers[_referee];
        if (referrer != address(0) && tokenAddress != address(0)) {
            referralRewards[referrer] += referralBonus;
            IERC20(tokenAddress).transfer(referrer, referralBonus);
        }
    }

    /**
     * @dev Get referral information for a user
     * @param _user Address of the user
     */
    function getReferralInfo(address _user) external view returns (address referrer, uint256 count, uint256 rewards) {
        return (referrers[_user], referralCount[_user], referralRewards[_user]);
    }

    // ============ SEASONAL COMPETITIONS ============

    /**
     * @dev Create a new season
     * @param _name Season name
     * @param _theme Season theme
     * @param _duration Duration in seconds
     * @param _bonusMultiplier Bonus multiplier for rewards
     */
    function createSeason(string memory _name, string memory _theme, uint256 _duration, uint256 _bonusMultiplier) external onlyOwner {
        uint256 seasonId = seasonCount;
        seasons[seasonId] = Season({
            name: _name,
            theme: _theme,
            startTime: block.timestamp,
            endTime: block.timestamp + _duration,
            bonusMultiplier: _bonusMultiplier,
            isActive: true,
            totalParticipants: 0,
            totalVotes: 0
        });

        currentSeasonId = seasonId;
        seasonCount++;
    }

    /**
     * @dev End current season and distribute season rewards
     */
    function endSeason() external onlyOwner {
        require(currentSeasonId < seasonCount, "No active season");
        Season storage season = seasons[currentSeasonId];
        require(season.isActive, "Season already ended");

        season.isActive = false;

        // Mint NFTs for top participants (simplified - in production would be more complex)
        if (address(nftContract) != address(0)) {
            // Mint achievement NFT for season winner
            nftContract.mintAchievement(owner(), "Season Champion");
        }
    }

    /**
     * @dev Get current season information
     */
    function getCurrentSeason() external view returns (uint256 seasonId, string memory name, string memory theme, uint256 endTime, bool isActive) {
        Season memory season = seasons[currentSeasonId];
        return (currentSeasonId, season.name, season.theme, season.endTime, season.isActive);
    }

    // ============ USER BADGES ============

    /**
     * @dev Award badge to user
     * @param _user Address of the user
     * @param _badge Badge name
     */
    function awardBadge(address _user, string memory _badge) public onlyOwner {
        require(!badgeExists[_badge], "Badge already exists");
        badgeExists[_badge] = true;
        userBadges[_user].push(_badge);
    }

    /**
     * @dev Get user badges
     * @param _user Address of the user
     */
    function getUserBadges(address _user) external view returns (string[] memory) {
        return userBadges[_user];
    }

    // ============ COMMUNITY CHALLENGES ============

    /**
     * @dev Create a community challenge
     * @param _name Challenge name
     * @param _description Challenge description
     * @param _duration Duration in seconds
     * @param _targetVotes Target number of votes
     * @param _rewardPool Reward pool amount
     */
    function createChallenge(string memory _name, string memory _description, uint256 _duration, uint256 _targetVotes, uint256 _rewardPool) external onlyOwner {
        uint256 challengeId = challengeCount;
        challenges[challengeId] = Challenge({
            name: _name,
            description: _description,
            startTime: block.timestamp,
            endTime: block.timestamp + _duration,
            targetVotes: _targetVotes,
            currentVotes: 0,
            rewardPool: _rewardPool,
            isActive: true,
            participants: new address[](0)
        });

        challengeCount++;
    }

    /**
     * @dev Participate in a challenge
     * @param _challengeId ID of the challenge
     */
    function participateInChallenge(uint256 _challengeId) external {
        require(_challengeId < challengeCount, "Invalid challenge ID");
        Challenge storage challenge = challenges[_challengeId];
        require(challenge.isActive, "Challenge not active");
        require(block.timestamp <= challenge.endTime, "Challenge ended");

        // Add participant if not already participating
        bool alreadyParticipating = false;
        for (uint256 i = 0; i < challenge.participants.length; i++) {
            if (challenge.participants[i] == msg.sender) {
                alreadyParticipating = true;
                break;
            }
        }

        if (!alreadyParticipating) {
            challenge.participants.push(msg.sender);
        }
    }

    /**
     * @dev Update challenge progress (called when votes are cast)
     * @param _challengeId ID of the challenge
     * @param _votes Number of votes to add
     */
    function updateChallengeProgress(uint256 _challengeId, uint256 _votes) external onlyOwner {
        require(_challengeId < challengeCount, "Invalid challenge ID");
        Challenge storage challenge = challenges[_challengeId];
        require(challenge.isActive, "Challenge not active");

        challenge.currentVotes += _votes;

        // Check if challenge completed
        if (challenge.currentVotes >= challenge.targetVotes) {
            challenge.isActive = false;
            // Distribute rewards to participants
            _distributeChallengeRewards(_challengeId);
        }
    }

    /**
     * @dev Distribute rewards for completed challenge
     * @param _challengeId ID of the challenge
     */
    function _distributeChallengeRewards(uint256 _challengeId) internal {
        Challenge memory challenge = challenges[_challengeId];
        uint256 rewardPerParticipant = challenge.rewardPool / challenge.participants.length;

        for (uint256 i = 0; i < challenge.participants.length; i++) {
            if (tokenAddress != address(0)) {
                IERC20(tokenAddress).transfer(challenge.participants[i], rewardPerParticipant);
            }
        }
    }

    /**
     * @dev Get challenge details
     * @param _challengeId ID of the challenge
     */
    function getChallenge(uint256 _challengeId) external view returns (
        string memory name,
        string memory description,
        uint256 startTime,
        uint256 endTime,
        uint256 targetVotes,
        uint256 currentVotes,
        uint256 rewardPool,
        bool isActive,
        uint256 participantCount
    ) {
        Challenge memory challenge = challenges[_challengeId];
        return (
            challenge.name,
            challenge.description,
            challenge.startTime,
            challenge.endTime,
            challenge.targetVotes,
            challenge.currentVotes,
            challenge.rewardPool,
            challenge.isActive,
            challenge.participants.length
        );
    }

    // ============ ENHANCED VOTING WITH GAMIFICATION ============

    /**
     * @dev Enhanced vote function with gamification features
     * @param _websiteId The ID of the website to vote for
     * @param _amount The amount of tokens to vote with
     */
    function voteWithGamification(uint256 _websiteId, uint256 _amount) external {
        // Call original vote function
        vote(_websiteId, _amount);

        // Additional gamification logic
        _processGamificationRewards(msg.sender, _amount);
    }



    /**
     * @dev Process gamification rewards after voting
     * @param _voter Address of the voter
     * @param _amount Amount voted
     */
    function _processGamificationRewards(address _voter, uint256 _amount) internal {
        // Reward referrer if applicable
        rewardReferrer(_voter);

        // Update season statistics
        if (currentSeasonId < seasonCount) {
            Season storage season = seasons[currentSeasonId];
            if (season.isActive && block.timestamp <= season.endTime) {
                season.totalVotes += _amount;
                // Track participants (simplified)
                season.totalParticipants++;
            }
        }

        // Update challenge progress
        for (uint256 i = 0; i < challengeCount; i++) {
            Challenge storage challenge = challenges[i];
            if (challenge.isActive && block.timestamp <= challenge.endTime) {
                updateChallengeProgress(i, _amount);
            }
        }

        // Award badges based on voting milestones
        _checkAndAwardBadges(_voter);
    }

    /**
     * @dev Check and award badges based on user achievements
     * @param _user Address of the user
     */
    function _checkAndAwardBadges(address _user) internal {
        VoterReputation memory reputation = voterReputations[_user];

        // Award badges based on reputation and activity
        if (reputation.totalVotes >= 10 && !badgeExists["Active Voter"]) {
            awardBadge(_user, "Active Voter");
        }

        if (reputation.score >= 100 && !badgeExists["Trusted Voter"]) {
            awardBadge(_user, "Trusted Voter");
        }

        if (referralCount[_user] >= 5 && !badgeExists["Community Builder"]) {
            awardBadge(_user, "Community Builder");
        }
    }
}
