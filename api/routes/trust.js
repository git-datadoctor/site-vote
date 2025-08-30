const express = require('express');
const Web3 = require('web3');
const router = express.Router();

// Initialize Web3 with provider
const web3 = new Web3(process.env.WEB3_PROVIDER || 'http://localhost:8545');

// Contract addresses (should be loaded from environment or config)
const VOTING_CONTRACT_ADDRESS = process.env.VOTING_CONTRACT_ADDRESS;
const TOKEN_CONTRACT_ADDRESS = process.env.TOKEN_CONTRACT_ADDRESS;

// Simplified contract ABIs (in production, import from artifacts)
const VOTING_ABI = [
  {
    "inputs": [{ "internalType": "uint256", "name": "_websiteId", "type": "uint256" }],
    "name": "getWebsite",
    "outputs": [
      { "internalType": "address", "name": "submitter", "type": "address" },
      { "internalType": "string", "name": "url", "type": "string" },
      { "internalType": "string", "name": "description", "type": "string" },
      { "internalType": "uint256", "name": "voteCount", "type": "uint256" },
      { "internalType": "uint256", "name": "creationTime", "type": "uint256" },
      { "internalType": "bool", "name": "isActive", "type": "bool" },
      { "internalType": "bool", "name": "isFlagged", "type": "bool" },
      { "internalType": "uint256", "name": "flagCount", "type": "uint256" },
      { "internalType": "string", "name": "communityBadge", "type": "string" }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getWebsiteCount",
    "outputs": [{ "internalType": "uint256", "name": "", "type": "uint256" }],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [{ "internalType": "uint256", "name": "_limit", "type": "uint256" }],
    "name": "getTopWebsites",
    "outputs": [
      { "internalType": "uint256[]", "name": "", "type": "uint256[]" },
      { "internalType": "uint256[]", "name": "", "type": "uint256[]" }
    ],
    "stateMutability": "view",
    "type": "function"
  }
];

// Middleware to verify API key
const verifyApiKey = (req, res, next) => {
  const apiKey = req.headers['x-api-key'];

  if (!apiKey) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'API key required'
    });
  }

  // In production, verify against database or secure storage
  const validApiKeys = process.env.API_KEYS ? process.env.API_KEYS.split(',') : [];

  if (!validApiKeys.includes(apiKey)) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'Invalid API key'
    });
  }

  next();
};

/**
 * @swagger
 * /trust/websites:
 *   get:
 *     summary: Get list of websites with trust data
 *     tags: [Trust]
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of websites to return
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           default: 0
 *         description: Offset for pagination
 *     responses:
 *       200:
 *         description: List of websites with trust scores
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 websites:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: integer
 *                       url:
 *                         type: string
 *                       description:
 *                         type: string
 *                       trustScore:
 *                         type: number
 *                       voteCount:
 *                         type: integer
 *                       isActive:
 *                         type: boolean
 *                       communityBadge:
 *                         type: string
 *       500:
 *         description: Server error
 */
router.get('/websites', verifyApiKey, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const offset = parseInt(req.query.offset) || 0;

    if (!VOTING_CONTRACT_ADDRESS) {
      return res.status(500).json({
        error: 'Configuration Error',
        message: 'Voting contract address not configured'
      });
    }

    const votingContract = new web3.eth.Contract(VOTING_ABI, VOTING_CONTRACT_ADDRESS);

    // Get total website count
    const totalCount = await votingContract.methods.getWebsiteCount().call();
    const endIndex = Math.min(offset + limit, parseInt(totalCount));

    const websites = [];

    // Get website data
    for (let i = offset; i < endIndex; i++) {
      try {
        const websiteData = await votingContract.methods.getWebsite(i).call();

        websites.push({
          id: i,
          url: websiteData.url,
          description: websiteData.description,
          trustScore: parseInt(websiteData.voteCount), // Simplified trust score
          voteCount: parseInt(websiteData.voteCount),
          isActive: websiteData.isActive,
          isFlagged: websiteData.isFlagged,
          flagCount: parseInt(websiteData.flagCount),
          communityBadge: websiteData.communityBadge,
          submitter: websiteData.submitter,
          creationTime: parseInt(websiteData.creationTime)
        });
      } catch (error) {
        console.error(`Error fetching website ${i}:`, error);
        // Continue with next website
      }
    }

    res.json({
      websites,
      pagination: {
        offset,
        limit,
        total: parseInt(totalCount),
        hasMore: endIndex < parseInt(totalCount)
      }
    });

  } catch (error) {
    console.error('Error fetching websites:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to fetch website data'
    });
  }
});

/**
 * @swagger
 * /trust/websites/{id}:
 *   get:
 *     summary: Get detailed trust data for a specific website
 *     tags: [Trust]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Website ID
 *     responses:
 *       200:
 *         description: Detailed website trust data
 *       404:
 *         description: Website not found
 *       500:
 *         description: Server error
 */
router.get('/websites/:id', verifyApiKey, async (req, res) => {
  try {
    const websiteId = parseInt(req.params.id);

    if (!VOTING_CONTRACT_ADDRESS) {
      return res.status(500).json({
        error: 'Configuration Error',
        message: 'Voting contract address not configured'
      });
    }

    const votingContract = new web3.eth.Contract(VOTING_ABI, VOTING_CONTRACT_ADDRESS);

    const websiteData = await votingContract.methods.getWebsite(websiteId).call();

    if (!websiteData.url || websiteData.url === '') {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Website not found'
      });
    }

    const website = {
      id: websiteId,
      url: websiteData.url,
      description: websiteData.description,
      trustScore: parseInt(websiteData.voteCount),
      voteCount: parseInt(websiteData.voteCount),
      isActive: websiteData.isActive,
      isFlagged: websiteData.isFlagged,
      flagCount: parseInt(websiteData.flagCount),
      communityBadge: websiteData.communityBadge,
      submitter: websiteData.submitter,
      creationTime: parseInt(websiteData.creationTime)
    };

    res.json({ website });

  } catch (error) {
    console.error('Error fetching website:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to fetch website data'
    });
  }
});

/**
 * @swagger
 * /trust/top-websites:
 *   get:
 *     summary: Get top websites by trust score
 *     tags: [Trust]
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of top websites to return
 *     responses:
 *       200:
 *         description: Top websites by trust score
 *       500:
 *         description: Server error
 */
router.get('/top-websites', verifyApiKey, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;

    if (!VOTING_CONTRACT_ADDRESS) {
      return res.status(500).json({
        error: 'Configuration Error',
        message: 'Voting contract address not configured'
      });
    }

    const votingContract = new web3.eth.Contract(VOTING_ABI, VOTING_CONTRACT_ADDRESS);

    const [websiteIds, scores] = await votingContract.methods.getTopWebsites(limit).call();

    const topWebsites = [];
    for (let i = 0; i < websiteIds.length; i++) {
      try {
        const websiteData = await votingContract.methods.getWebsite(websiteIds[i]).call();
        topWebsites.push({
          id: parseInt(websiteIds[i]),
          url: websiteData.url,
          description: websiteData.description,
          trustScore: parseInt(scores[i]),
          voteCount: parseInt(websiteData.voteCount),
          rank: i + 1
        });
      } catch (error) {
        console.error(`Error fetching top website ${websiteIds[i]}:`, error);
      }
    }

    res.json({ topWebsites });

  } catch (error) {
    console.error('Error fetching top websites:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to fetch top websites'
    });
  }
});

module.exports = router;
