// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract VoteToken is ERC20, ERC20Burnable, Ownable {
    // Constants
    uint256 public constant INITIAL_SUPPLY = 1000000 * 10**18; // 1 million tokens
    uint256 public constant REWARD_AMOUNT = 100 * 10**18; // 100 tokens per reward

    // Voting contract address
    address public votingContract;

    // Events
    event RewardsDistributed(address indexed voter, uint256 amount);
    event VotingContractSet(address indexed votingContract);

    modifier onlyVotingContract() {
        require(msg.sender == votingContract, "Caller is not the voting contract");
        _;
    }

    constructor() ERC20("SiteVote Token", "SVT") {
        _mint(msg.sender, INITIAL_SUPPLY);
    }

    /**
     * @dev Set the voting contract address
     * @param _votingContract Address of the voting contract
     */
    function setVotingContract(address _votingContract) external onlyOwner {
        require(_votingContract != address(0), "Invalid voting contract address");
        votingContract = _votingContract;
        emit VotingContractSet(_votingContract);
    }

    /**
     * @dev Mint new tokens (owner only for initial distribution)
     * @param to Address to mint tokens to
     * @param amount Amount of tokens to mint
     */
    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount);
    }

    /**
     * @dev Distribute rewards to voters (called by voting contract)
     * @param voter Address of the voter to reward
     * @param amount Amount of tokens to reward
     */
    function distributeReward(address voter, uint256 amount) external onlyVotingContract {
        require(voter != address(0), "Invalid voter address");
        require(amount > 0, "Reward amount must be positive");
        
        _mint(voter, amount);
        emit RewardsDistributed(voter, amount);
    }

    /**
     * @dev Get token balance of an address
     * @param account Address to check balance for
     */
    function getBalance(address account) external view returns (uint256) {
        return balanceOf(account);
    }

    /**
     * @dev Transfer tokens with additional checks
     * @param to Recipient address
     * @param amount Amount to transfer
     */
    function safeTransfer(address to, uint256 amount) external returns (bool) {
        require(to != address(0), "Transfer to zero address");
        require(amount > 0, "Transfer amount must be positive");
        require(balanceOf(msg.sender) >= amount, "Insufficient balance");
        
        _transfer(msg.sender, to, amount);
        return true;
    }

    /**
     * @dev Batch transfer tokens to multiple addresses
     * @param recipients Array of recipient addresses
     * @param amounts Array of amounts to transfer
     */
    function batchTransfer(address[] memory recipients, uint256[] memory amounts) external onlyOwner {
        require(recipients.length == amounts.length, "Arrays length mismatch");
        
        for (uint256 i = 0; i < recipients.length; i++) {
            require(recipients[i] != address(0), "Invalid recipient address");
            require(amounts[i] > 0, "Invalid amount");
            
            _transfer(msg.sender, recipients[i], amounts[i]);
        }
    }

    /**
     * @dev Get total supply information
     */
    function getTokenInfo() external view returns (uint256 total, uint256 decimals) {
        return (totalSupply(), 18);
    }
}
