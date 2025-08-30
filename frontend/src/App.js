import React, { useState, useEffect } from 'react';
import Web3 from 'web3';
import Web3Modal from 'web3modal';
import WalletConnectProvider from '@walletconnect/web3-provider';
import './App.css';

// Contract ABIs
const VOTING_ABI = [
  {
    "inputs": [],
    "stateMutability": "nonpayable",
    "type": "constructor"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "previousOwner",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "newOwner",
        "type": "address"
      }
    ],
    "name": "OwnershipTransferred",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "voter",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "RewardDistributed",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "uint256",
        "name": "websiteId",
        "type": "uint256"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "voter",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "Voted",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "uint256",
        "name": "websiteId",
        "type": "uint256"
      }
    ],
    "name": "WebsiteDeactivated",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "uint256",
        "name": "websiteId",
        "type": "uint256"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "submitter",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "string",
        "name": "url",
        "type": "string"
      }
    ],
    "name": "WebsiteSubmitted",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "user",
        "type": "address"
      }
    ],
    "name": "IdentityAttested",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "user",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "round",
        "type": "uint256"
      }
    ],
    "name": "CaptchaVerified",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "uint256",
        "name": "websiteId",
        "type": "uint256"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "flagger",
        "type": "address"
      }
    ],
    "name": "WebsiteFlagged",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "uint256",
        "name": "websiteId",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "string",
        "name": "badge",
        "type": "string"
      }
    ],
    "name": "CommunityBadgeAssigned",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "voter",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "newScore",
        "type": "uint256"
      }
    ],
    "name": "VoterReputationUpdated",
    "type": "event"
  },
  {
    "inputs": [],
    "name": "MIN_VOTE_AMOUNT",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "VOTING_PERIOD",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "currentRound",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_websiteId",
        "type": "uint256"
      }
    ],
    "name": "deactivateWebsite",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getRoundInfo",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "round",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "startTime",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "endTime",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_limit",
        "type": "uint256"
      }
    ],
    "name": "getTopWebsites",
    "outputs": [
      {
        "internalType": "uint256[]",
        "name": "",
        "type": "uint256[]"
      },
      {
        "internalType": "uint256[]",
        "name": "",
        "type": "uint256[]"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_websiteId",
        "type": "uint256"
      }
    ],
    "name": "getVotes",
    "outputs": [
      {
        "components": [
          {
            "internalType": "address",
            "name": "voter",
            "type": "address"
          },
          {
            "internalType": "uint256",
            "name": "amount",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "timestamp",
            "type": "uint256"
          }
        ],
        "internalType": "struct Voting.Vote[]",
        "name": "",
        "type": "tuple[]"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_websiteId",
        "type": "uint256"
      }
    ],
    "name": "getWebsite",
    "outputs": [
      {
        "internalType": "address",
        "name": "submitter",
        "type": "address"
      },
      {
        "internalType": "string",
        "name": "url",
        "type": "string"
      },
      {
        "internalType": "string",
        "name": "description",
        "type": "string"
      },
      {
        "internalType": "uint256",
        "name": "voteCount",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "creationTime",
        "type": "uint256"
      },
      {
        "internalType": "bool",
        "name": "isActive",
        "type": "bool"
      },
      {
        "internalType": "bool",
        "name": "isFlagged",
        "type": "bool"
      },
      {
        "internalType": "uint256",
        "name": "flagCount",
        "type": "uint256"
      },
      {
        "internalType": "string",
        "name": "communityBadge",
        "type": "string"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getWebsiteCount",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      },
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "name": "hasVoted",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "owner",
    "outputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "renounceOwnership",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "name": "roundEndTime",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "roundStartTime",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "startNewRound",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "string",
        "name": "_url",
        "type": "string"
      },
      {
        "internalType": "string",
        "name": "_description",
        "type": "string"
      }
    ],
    "name": "submitWebsite",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "newOwner",
        "type": "address"
      }
    ],
    "name": "transferOwnership",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      },
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "name": "userVotesPerWebsite",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_websiteId",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "_amount",
        "type": "uint256"
      }
    ],
    "name": "vote",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "websiteCount",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "name": "websiteVotes",
    "outputs": [
      {
        "internalType": "address",
        "name": "voter",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "timestamp",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "name": "websites",
    "outputs": [
      {
        "internalType": "address",
        "name": "submitter",
        "type": "address"
      },
      {
        "internalType": "string",
        "name": "url",
        "type": "string"
      },
      {
        "internalType": "string",
        "name": "description",
        "type": "string"
      },
      {
        "internalType": "uint256",
        "name": "voteCount",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "creationTime",
        "type": "uint256"
      },
      {
        "internalType": "bool",
        "name": "isActive",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_websiteId",
        "type": "uint256"
      }
    ],
    "name": "flagWebsite",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_websiteId",
        "type": "uint256"
      },
      {
        "internalType": "string",
        "name": "_badge",
        "type": "string"
      }
    ],
    "name": "assignCommunityBadge",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "_voter",
        "type": "address"
      }
    ],
    "name": "getVoterReputation",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "_user",
        "type": "address"
      }
    ],
    "name": "attestIdentity",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "_user",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "_round",
        "type": "uint256"
      }
    ],
    "name": "verifyCaptcha",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  }
];

const TOKEN_ABI = [
  {
    "inputs": [],
    "stateMutability": "nonpayable",
    "type": "constructor"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "owner",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "spender",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "value",
        "type": "uint256"
      }
    ],
    "name": "Approval",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "previousOwner",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "newOwner",
        "type": "address"
      }
    ],
    "name": "OwnershipTransferred",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "voter",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "RewardsDistributed",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "from",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "to",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "value",
        "type": "uint256"
      }
    ],
    "name": "Transfer",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "votingContract",
        "type": "address"
      }
    ],
    "name": "VotingContractSet",
    "type": "event"
  },
  {
    "inputs": [],
    "name": "INITIAL_SUPPLY",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "REWARD_AMOUNT",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "owner",
        "type": "address"
      },
      {
        "internalType": "address",
        "name": "spender",
        "type": "address"
      }
    ],
    "name": "allowance",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "spender",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "approve",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "account",
        "type": "address"
      }
    ],
    "name": "balanceOf",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address[]",
        "name": "recipients",
        "type": "address[]"
      },
      {
        "internalType": "uint256[]",
        "name": "amounts",
        "type": "uint256[]"
      }
    ],
    "name": "batchTransfer",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "burn",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "account",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "burnFrom",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "decimals",
    "outputs": [
      {
        "internalType": "uint8",
        "name": "",
        "type": "uint8"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "spender",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "subtractedValue",
        "type": "uint256"
      }
    ],
    "name": "decreaseAllowance",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "voter",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "distributeReward",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "account",
        "type": "address"
      }
    ],
    "name": "getBalance",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getTokenInfo",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "total",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "decimals",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "spender",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "addedValue",
        "type": "uint256"
      }
    ],
    "name": "increaseAllowance",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "to",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "mint",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "name",
    "outputs": [
      {
        "internalType": "string",
        "name": "",
        "type": "string"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "owner",
    "outputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "renounceOwnership",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "to",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "safeTransfer",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "_votingContract",
        "type": "address"
      }
    ],
    "name": "setVotingContract",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "symbol",
    "outputs": [
      {
        "internalType": "string",
        "name": "",
        "type": "string"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "totalSupply",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "to",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "transfer",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "from",
        "type": "address"
      },
      {
        "internalType": "address",
        "name": "to",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "transferFrom",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "newOwner",
        "type": "address"
      }
    ],
    "name": "transferOwnership",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "votingContract",
    "outputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  }
];

// New RewardDistributor ABI (simplified)
const REWARD_DISTRIBUTOR_ABI = [
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "round",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "topLimit",
        "type": "uint256"
      }
    ],
    "name": "distributeRewards",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "rewardAmountPerRound",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  }
];

// Contract addresses
const VOTING_ADDRESS = "0x5FC8d32690cc91D4c39d9d3abcBD16989F875707";
const TOKEN_ADDRESS = "0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9";
const REWARD_DISTRIBUTOR_ADDRESS = "0xYourRewardDistributorAddress"; // To be updated after deployment

function App() {
  const [web3, setWeb3] = useState(null);
  const [account, setAccount] = useState(null);
  const [votingContract, setVotingContract] = useState(null);
  const [tokenContract, setTokenContract] = useState(null);
  const [rewardDistributorContract, setRewardDistributorContract] = useState(null);
  const [websites, setWebsites] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [loading, setLoading] = useState(false);
  const [currentRound, setCurrentRound] = useState(0);
  const [rewardAmount, setRewardAmount] = useState("0");
  const [roundInfo, setRoundInfo] = useState({ round: 0, startTime: 0, endTime: 0 });
  const [userReputation, setUserReputation] = useState({ score: 0, totalVotes: 0, accurateVotes: 0 });
  const [isAttested, setIsAttested] = useState(false);
  const [topWebsites, setTopWebsites] = useState([]);
  const [currentSeason, setCurrentSeason] = useState({ name: '', theme: '', endTime: 0, isActive: false });
  const [userBadges, setUserBadges] = useState([]);
  const [referralInfo, setReferralInfo] = useState({ referrer: '', count: 0, rewards: 0 });

  const connectWallet = async () => {
    try {
      setLoading(true);
      const providerOptions = {
        walletconnect: {
          package: WalletConnectProvider,
          options: {
            infuraId: "your-infura-id" // Replace with your Infura ID
          }
        }
      };

      const web3Modal = new Web3Modal({
        network: "mainnet", // optional
        cacheProvider: true, // optional
        providerOptions // required
      });

      const provider = await web3Modal.connect();
      const web3Instance = new Web3(provider);
      setWeb3(web3Instance);

      const accounts = await web3Instance.eth.getAccounts();
      setAccount(accounts[0]);
      setIsConnected(true);

      // Initialize contracts
      const voting = new web3Instance.eth.Contract(VOTING_ABI, VOTING_ADDRESS);
      const token = new web3Instance.eth.Contract(TOKEN_ABI, TOKEN_ADDRESS);

      setVotingContract(voting);
      setTokenContract(token);

      // Load websites
      await loadWebsites();

      // Load reward distributor
      await loadRewardDistributor(web3Instance);

    } catch (error) {
      console.error("Error connecting wallet:", error);
      // Reset loading state on error
      setLoading(false);
    } finally {
      setLoading(false);
    }
  };

  const disconnectWallet = async () => {
    try {
      setLoading(true);

      // Clear Web3Modal cache
      const web3Modal = new Web3Modal({
        network: "mainnet",
        cacheProvider: true,
        providerOptions: {
          walletconnect: {
            package: WalletConnectProvider,
            options: {
              infuraId: "your-infura-id"
            }
          }
        }
      });
      await web3Modal.clearCachedProvider();

      // Reset all state
      setWeb3(null);
      setAccount(null);
      setVotingContract(null);
      setTokenContract(null);
      setRewardDistributorContract(null);
      setWebsites([]);
      setIsConnected(false);
      setCurrentRound(0);
      setRewardAmount("0");

    } catch (error) {
      console.error("Error disconnecting wallet:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadWebsites = async () => {
    if (!votingContract) return;

    try {
      const count = await votingContract.methods.getWebsiteCount().call();
      const websitesList = [];

      for (let i = 0; i < count; i++) {
        const website = await votingContract.methods.getWebsite(i).call();
        websitesList.push({
          id: i,
          url: website.url,
          description: website.description,
          voteCount: website.voteCount,
          submitter: website.submitter,
          isActive: website.isActive,
          isFlagged: website.isFlagged,
          flagCount: website.flagCount,
          communityBadge: website.communityBadge
        });
      }

      setWebsites(websitesList);
    } catch (error) {
      console.error("Error loading websites:", error);
    }
  };

  const submitWebsite = async (url, description) => {
    if (!votingContract || !account) return;

    try {
      setLoading(true);
      await votingContract.methods.submitWebsite(url, description).send({ from: account });
      await loadWebsites(); // Reload websites list
      alert("Website submitted successfully!");
    } catch (error) {
      console.error("Error submitting website:", error);
      alert("Error submitting website");
    } finally {
      setLoading(false);
    }
  };

  const voteForWebsite = async (websiteId, amount) => {
    if (!votingContract || !account || !tokenContract) return;

    try {
      setLoading(true);

      // First approve token spending
      await tokenContract.methods.approve(VOTING_ADDRESS, amount).send({ from: account });

      // Then vote
      await votingContract.methods.vote(websiteId, amount).send({ from: account });

      await loadWebsites(); // Reload to update vote counts
      alert("Vote submitted successfully!");
    } catch (error) {
      console.error("Error voting:", error);
      alert("Error submitting vote");
    } finally {
      setLoading(false);
    }
  };

  const getTokenBalance = async () => {
    if (!tokenContract || !account) return;

    try {
      const balance = await tokenContract.methods.balanceOf(account).call();
      return balance;
    } catch (error) {
      console.error("Error getting balance:", error);
      return "0";
    }
  };

  // New: Load reward distributor contract and fetch reward info
  const loadRewardDistributor = async (web3Instance) => {
    try {
      const rewardContract = new web3Instance.eth.Contract(REWARD_DISTRIBUTOR_ABI, REWARD_DISTRIBUTOR_ADDRESS);
      setRewardDistributorContract(rewardContract);

      const round = await votingContract.methods.currentRound().call();
      setCurrentRound(round);

      const reward = await rewardContract.methods.rewardAmountPerRound().call();
      setRewardAmount(web3Instance.utils.fromWei(reward, 'ether'));

      // Load round info
      await loadRoundInfo();

      // Load user reputation
      await loadUserReputation();

      // Load top websites
      await loadTopWebsites();

      // Load user badges and referral info
      await loadUserProfile();

    } catch (error) {
      console.error("Error loading reward distributor:", error);
    }
  };

  // Load current round information
  const loadRoundInfo = async () => {
    if (!votingContract) return;

    try {
      const roundInfo = await votingContract.methods.getRoundInfo().call();
      setRoundInfo({
        round: parseInt(roundInfo.round),
        startTime: parseInt(roundInfo.startTime),
        endTime: parseInt(roundInfo.endTime)
      });
    } catch (error) {
      console.error("Error loading round info:", error);
    }
  };

  // Load user reputation data
  const loadUserReputation = async () => {
    if (!votingContract || !account) return;

    try {
      const reputation = await votingContract.methods.getVoterReputation(account).call();
      setUserReputation({
        score: parseInt(reputation),
        totalVotes: 0, // Would need additional contract method
        accurateVotes: 0 // Would need additional contract method
      });
    } catch (error) {
      console.error("Error loading user reputation:", error);
    }
  };

  // Load top websites for leaderboard
  const loadTopWebsites = async () => {
    if (!votingContract) return;

    try {
      const [topIds, scores] = await votingContract.methods.getTopWebsites(10).call();
      const topWebsitesData = [];

      for (let i = 0; i < topIds.length; i++) {
        const website = await votingContract.methods.getWebsite(topIds[i]).call();
        topWebsitesData.push({
          id: parseInt(topIds[i]),
          url: website.url,
          description: website.description,
          voteCount: parseInt(website.voteCount),
          trustScore: parseInt(scores[i])
        });
      }

      setTopWebsites(topWebsitesData);
    } catch (error) {
      console.error("Error loading top websites:", error);
    }
  };

  // Load user profile data (badges, referrals)
  const loadUserProfile = async () => {
    if (!account) return;

    // This would require additional contract methods for badges and referrals
    // For now, set placeholder data
    setUserBadges([]);
    setReferralInfo({ referrer: '', count: 0, rewards: 0 });
  };

  // Attest identity for anti-cheating
  const attestIdentity = async () => {
    if (!votingContract || !account) return;

    try {
      setLoading(true);
      await votingContract.methods.attestIdentity(account).send({ from: account });
      setIsAttested(true);
      alert("Identity attested successfully!");
    } catch (error) {
      console.error("Error attesting identity:", error);
      alert("Error attesting identity");
    } finally {
      setLoading(false);
    }
  };

  // Flag a website
  const flagWebsite = async (websiteId) => {
    if (!votingContract || !account) return;

    try {
      setLoading(true);
      await votingContract.methods.flagWebsite(websiteId).send({ from: account });
      await loadWebsites(); // Reload to update flag count
      alert("Website flagged successfully!");
    } catch (error) {
      console.error("Error flagging website:", error);
      alert("Error flagging website");
    } finally {
      setLoading(false);
    }
  };



  return (
    <div className="App">
      <header className="App-header">
        <h1>SiteVote 🗳️</h1>
        <p>Vote for trustworthy websites and earn rewards</p>

        {!isConnected ? (
          <button onClick={connectWallet} disabled={loading}>
            {loading ? 'Connecting...' : 'Connect Wallet'}
          </button>
        ) : (
          <div>
            <p>Connected: {account}</p>
            <button onClick={disconnectWallet} disabled={loading}>
              {loading ? 'Disconnecting...' : 'Disconnect'}
            </button>
          </div>
        )}
      </header>

      <main>
        {isConnected && (
          <div className="dashboard">
            <section className="website-submission">
              <h2>Submit a Website</h2>
              <form onSubmit={(e) => {
                e.preventDefault();
                const url = e.target.url.value;
                const description = e.target.description.value;
                submitWebsite(url, description);
              }}>
                <input type="url" name="url" placeholder="Website URL" required />
                <textarea name="description" placeholder="Website description" required />
                <button type="submit" disabled={loading}>
                  {loading ? 'Submitting...' : 'Submit Website'}
                </button>
              </form>
            </section>

            <section className="websites-list">
              <h2>Websites to Vote On</h2>
              {websites.length === 0 ? (
                <p>No websites submitted yet. Be the first to submit one!</p>
              ) : (
                <div className="websites-grid">
                  {websites.map(website => (
                    <div key={website.id} className="website-card">
                      <h3>{website.url}</h3>
                      <p>{website.description}</p>
                      <p>Votes: {website.voteCount}</p>
                      <p>Submitted by: {website.submitter.slice(0, 8)}...{website.submitter.slice(-6)}</p>
                      {website.communityBadge && (
                        <p><strong>🏆 Community Badge: {website.communityBadge}</strong></p>
                      )}
                      {website.isFlagged && (
                        <p style={{color: 'red'}}>⚠️ Flagged ({website.flagCount} flags)</p>
                      )}
                      {website.isActive && !website.isFlagged && (
                        <button
                          onClick={() => voteForWebsite(website.id, Web3.utils.toWei('1', 'ether'))}
                          disabled={loading}
                        >
                          Vote (1 SVT)
                        </button>
                      )}
                      {website.isFlagged && (
                        <p style={{color: 'orange'}}>Voting disabled - website flagged</p>
                      )}
                      {!website.isActive && (
                        <p style={{color: 'gray'}}>Website deactivated</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="user-info">
              <h2>Your Information</h2>
              <p>Token Balance: <span id="token-balance">Loading...</span></p>
              <p>Voting Power: 1 SVT = 1 Vote</p>
              <p>Current Round: {currentRound}</p>
              <p>Reward per Round: {rewardAmount} SVT</p>
            </section>
          </div>
        )}
      </main>

      <footer>
        <p>Built with ❤️ for the decentralized web</p>
      </footer>
    </div>
  );
}

export default App;
