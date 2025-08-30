# SiteVote DApp 🗳️

A blockchain-based voting and reward system where users vote for trustworthy websites and earn rewards based on community consensus.

## 🚀 Features

### Phase 1: MVP Development ✅
- ✅ Website submission and listing system
- ✅ User registration and wallet connection
- ✅ Token voting system (1 vote per token)
- ✅ Smart contract to record votes on-chain
- ✅ UI for browsing, voting, and seeing results
- ✅ Basic leaderboard of top-voted websites

### Phase 2: Reward Mechanism ✅
- ✅ Time-based voting rounds
- ✅ Reward distribution smart contract
- ✅ Anti-cheating logic
- ✅ Oracle integration for external metrics

### Phase 3: Trust & Reputation ✅
- ✅ Trust metrics (HTTPS, uptime, backlinks)
- ✅ Community badges
- ✅ Voter reputation system
- ✅ Fraud reporting and flagging

### Phase 4: Gamification ✅
- ✅ Seasonal competitions
- ✅ NFT rewards for achievements
- ✅ Referral system with bonuses
- ✅ DAO governance for community proposals
- ✅ Mobile-responsive design

### Phase 5: Scaling & Ecosystem Integration 🆕
- ✅ **Multi-chain Support**: Polygon and Base networks
- ✅ **3rd-Party API**: REST API for trust data access
- ✅ **Browser Extension**: Trust indicators for websites
- ✅ **Decentralization Roadmap**: Phased community governance
- 🔄 Cross-chain bridges (in development)
- 🔄 DAO tooling integrations (in development)

## 🛠️ Tech Stack

- **Smart Contracts**: Solidity, Hardhat, OpenZeppelin
- **Frontend**: React, Web3.js, Web3Modal
- **Blockchain**: Ethereum (testnet/mainnet compatible)
- **Wallet Support**: MetaMask, WalletConnect

## 📦 Installation

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- MetaMask browser extension

### Backend Setup

1. Install dependencies:
```bash
npm install
```

2. Compile contracts:
```bash
npm run compile
```

3. Run tests:
```bash
npm run test
```

4. Start local blockchain:
```bash
npm run node
```

5. Deploy contracts (in a new terminal):
```bash
npm run deploy
```

### Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Update contract addresses:
   - After deployment, copy the contract addresses from `deployment-info.json`
   - Update `VOTING_ADDRESS` and `TOKEN_ADDRESS` in `frontend/src/App.js`

4. Start development server:
```bash
npm start
```

## 📋 Smart Contracts

### Voting.sol
Main voting contract that handles:
- Website submission
- Vote recording
- Round management
- Leaderboard functionality

### VoteToken.sol
ERC20 token used for:
- Voting power (1 token = 1 vote)
- Reward distribution
- Governance (future)

## 🎯 Usage

1. **Connect Wallet**: Click "Connect Wallet" to connect your MetaMask
2. **Submit Website**: Enter a URL and description to submit a website
3. **Vote**: Use your tokens to vote for trustworthy websites
4. **Earn Rewards**: Get rewarded when your votes align with community consensus

## 🔧 Configuration

### Environment Variables
Create a `.env` file in the root directory:

```env
PRIVATE_KEY=your_private_key_for_deployment
SEPOLIA_URL=https://sepolia.infura.io/v3/your_infura_id
```

### Network Configuration
Update `hardhat.config.js` for different networks:
- Localhost (default)
- Sepolia testnet
- Mainnet

## 🧪 Testing

Run comprehensive tests:
```bash
npm test
```

Tests cover:
- Contract deployment
- Website submission
- Voting functionality
- Token operations
- Integration tests

## 📊 Deployment

### Local Development
```bash
npm run node
npm run deploy
```

### Testnet Deployment
```bash
npx hardhat run scripts/deploy.js --network sepolia
```

### Mainnet Deployment
```bash
npx hardhat run scripts/deploy.js --network mainnet
```

## 🎨 Frontend Features

- Responsive design
- Wallet connectivity (MetaMask, WalletConnect)
- Real-time vote updates
- Website submission form
- Leaderboard display
- Token balance tracking

## 🔒 Security Features

- Reentrancy protection
- Input validation
- Access control modifiers
- Safe math operations
- Round-based voting periods

## 📈 Roadmap

### Phase 2: Reward Mechanism
- [ ] Time-based voting rounds
- [ ] Reward distribution smart contract
- [ ] Anti-cheating logic
- [ ] Oracle integration for external metrics

### Phase 3: Trust & Reputation
- [ ] Trust metrics (HTTPS, uptime, backlinks)
- [ ] Community badges
- [ ] Voter reputation system
- [ ] Fraud reporting

### Phase 4: Gamification
- [ ] Seasonal competitions
- [ ] NFT rewards
- [ ] Referral system
- [ ] Mobile dApp

### Phase 5: Scaling & Integration
- [ ] Multi-chain support
- [ ] API for third-party apps
- [ ] Browser/search engine integration
- [ ] Full decentralization

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details

## 🆘 Support

For support and questions:
- Open an issue on GitHub
- Check the documentation
- Join our community Discord

---

Built with ❤️ for the decentralized web
