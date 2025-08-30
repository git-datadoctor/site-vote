// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "./Voting.sol";

contract DAO is Ownable, ReentrancyGuard {
    Voting public votingContract;
    IERC20 public governanceToken;

    struct Proposal {
        uint256 id;
        address proposer;
        string description;
        uint256 startTime;
        uint256 endTime;
        uint256 forVotes;
        uint256 againstVotes;
        uint256 abstainVotes;
        bool executed;
        bool canceled;
        mapping(address => bool) hasVoted;
        mapping(address => uint8) votes; // 0 = Against, 1 = For, 2 = Abstain
    }

    struct ProposalAction {
        address target;
        uint256 value;
        bytes data;
    }

    mapping(uint256 => Proposal) public proposals;
    mapping(uint256 => ProposalAction[]) public proposalActions;
    uint256 public proposalCount;

    uint256 public constant VOTING_PERIOD = 7 days;
    uint256 public constant PROPOSAL_THRESHOLD = 1000 * 10**18; // 1000 tokens to create proposal
    uint256 public constant QUORUM_THRESHOLD = 10000 * 10**18; // 10000 tokens for quorum

    event ProposalCreated(uint256 indexed proposalId, address indexed proposer, string description);
    event VoteCast(uint256 indexed proposalId, address indexed voter, uint8 support, uint256 weight);
    event ProposalExecuted(uint256 indexed proposalId);
    event ProposalCanceled(uint256 indexed proposalId);

    constructor(address _votingContract, address _governanceToken) {
        require(_votingContract != address(0), "Invalid voting contract");
        require(_governanceToken != address(0), "Invalid governance token");

        votingContract = Voting(_votingContract);
        governanceToken = IERC20(_governanceToken);
    }

    /**
     * @dev Create a new proposal
     * @param _description Description of the proposal
     * @param _targets Array of target addresses for proposal actions
     * @param _values Array of ETH values for proposal actions
     * @param _calldatas Array of function call data for proposal actions
     */
    function propose(
        string memory _description,
        address[] memory _targets,
        uint256[] memory _values,
        bytes[] memory _calldatas
    ) external returns (uint256) {
        require(governanceToken.balanceOf(msg.sender) >= PROPOSAL_THRESHOLD, "Insufficient tokens to propose");
        require(_targets.length == _values.length && _targets.length == _calldatas.length, "Invalid proposal parameters");
        require(_targets.length > 0, "Empty proposal");

        uint256 proposalId = proposalCount;
        Proposal storage proposal = proposals[proposalId];
        proposal.id = proposalId;
        proposal.proposer = msg.sender;
        proposal.description = _description;
        proposal.startTime = block.timestamp;
        proposal.endTime = block.timestamp + VOTING_PERIOD;
        proposal.executed = false;
        proposal.canceled = false;

        // Store proposal actions
        for (uint256 i = 0; i < _targets.length; i++) {
            proposalActions[proposalId].push(ProposalAction({
                target: _targets[i],
                value: _values[i],
                data: _calldatas[i]
            }));
        }

        proposalCount++;

        emit ProposalCreated(proposalId, msg.sender, _description);
        return proposalId;
    }

    /**
     * @dev Cast vote on a proposal
     * @param _proposalId ID of the proposal
     * @param _support Vote type: 0 = Against, 1 = For, 2 = Abstain
     */
    function castVote(uint256 _proposalId, uint8 _support) external {
        require(_support <= 2, "Invalid vote type");
        require(_proposalId < proposalCount, "Invalid proposal ID");

        Proposal storage proposal = proposals[_proposalId];
        require(block.timestamp >= proposal.startTime, "Voting not started");
        require(block.timestamp <= proposal.endTime, "Voting ended");
        require(!proposal.executed, "Proposal already executed");
        require(!proposal.canceled, "Proposal canceled");
        require(!proposal.hasVoted[msg.sender], "Already voted");

        uint256 voterBalance = governanceToken.balanceOf(msg.sender);
        require(voterBalance > 0, "No voting power");

        proposal.hasVoted[msg.sender] = true;
        proposal.votes[msg.sender] = _support;

        if (_support == 0) {
            proposal.againstVotes += voterBalance;
        } else if (_support == 1) {
            proposal.forVotes += voterBalance;
        } else {
            proposal.abstainVotes += voterBalance;
        }

        emit VoteCast(_proposalId, msg.sender, _support, voterBalance);
    }

    /**
     * @dev Execute a successful proposal
     * @param _proposalId ID of the proposal to execute
     */
    function execute(uint256 _proposalId) external nonReentrant {
        require(_proposalId < proposalCount, "Invalid proposal ID");

        Proposal storage proposal = proposals[_proposalId];
        require(block.timestamp > proposal.endTime, "Voting not ended");
        require(!proposal.executed, "Proposal already executed");
        require(!proposal.canceled, "Proposal canceled");

        // Check if proposal passed
        uint256 totalVotes = proposal.forVotes + proposal.againstVotes + proposal.abstainVotes;
        require(totalVotes >= QUORUM_THRESHOLD, "Quorum not reached");
        require(proposal.forVotes > proposal.againstVotes, "Proposal did not pass");

        // Execute proposal actions
        ProposalAction[] storage actions = proposalActions[_proposalId];
        for (uint256 i = 0; i < actions.length; i++) {
            (bool success, ) = actions[i].target.call{value: actions[i].value}(actions[i].data);
            require(success, "Proposal action failed");
        }

        proposal.executed = true;
        emit ProposalExecuted(_proposalId);
    }

    /**
     * @dev Cancel a proposal (only by proposer before voting ends)
     * @param _proposalId ID of the proposal to cancel
     */
    function cancel(uint256 _proposalId) external {
        require(_proposalId < proposalCount, "Invalid proposal ID");

        Proposal storage proposal = proposals[_proposalId];
        require(msg.sender == proposal.proposer, "Only proposer can cancel");
        require(block.timestamp < proposal.endTime, "Voting already ended");
        require(!proposal.executed, "Cannot cancel executed proposal");

        proposal.canceled = true;
        emit ProposalCanceled(_proposalId);
    }

    /**
     * @dev Get proposal state
     * @param _proposalId ID of the proposal
     */
    function getProposalState(uint256 _proposalId) external view returns (
        uint256 id,
        address proposer,
        string memory description,
        uint256 startTime,
        uint256 endTime,
        uint256 forVotes,
        uint256 againstVotes,
        uint256 abstainVotes,
        bool executed,
        bool canceled
    ) {
        Proposal storage proposal = proposals[_proposalId];
        return (
            proposal.id,
            proposal.proposer,
            proposal.description,
            proposal.startTime,
            proposal.endTime,
            proposal.forVotes,
            proposal.againstVotes,
            proposal.abstainVotes,
            proposal.executed,
            proposal.canceled
        );
    }

    /**
     * @dev Get proposal actions
     * @param _proposalId ID of the proposal
     */
    function getProposalActions(uint256 _proposalId) external view returns (ProposalAction[] memory) {
        return proposalActions[_proposalId];
    }

    /**
     * @dev Get voting power of an address
     * @param _account Address to check
     */
    function getVotes(address _account) external view returns (uint256) {
        return governanceToken.balanceOf(_account);
    }

    /**
     * @dev Check if proposal can be executed
     * @param _proposalId ID of the proposal
     */
    function canExecute(uint256 _proposalId) external view returns (bool) {
        Proposal storage proposal = proposals[_proposalId];
        if (proposal.executed || proposal.canceled || block.timestamp <= proposal.endTime) {
            return false;
        }

        uint256 totalVotes = proposal.forVotes + proposal.againstVotes + proposal.abstainVotes;
        return totalVotes >= QUORUM_THRESHOLD && proposal.forVotes > proposal.againstVotes;
    }
}
