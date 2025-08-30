const { ethers } = require("hardhat");

async function main() {
  console.log("🚀 Starting deployment of SiteVote contracts...");

  // Get the deployer account
  const [deployer] = await ethers.getSigners();
  console.log("📋 Deploying contracts with account:", deployer.address);
  console.log("💰 Account balance:", (await ethers.provider.getBalance(deployer.address)).toString());

  // Deploy VoteToken first
  console.log("\n📦 Deploying VoteToken...");
  const VoteToken = await ethers.getContractFactory("VoteToken");
  const voteToken = await VoteToken.deploy();
  await voteToken.waitForDeployment();
  const voteTokenAddress = await voteToken.getAddress();
  console.log("✅ VoteToken deployed to:", voteTokenAddress);

  // Deploy Voting contract
  console.log("\n📦 Deploying Voting contract...");
  const Voting = await ethers.getContractFactory("Voting");
  const voting = await Voting.deploy();
  await voting.waitForDeployment();
  const votingAddress = await voting.getAddress();
  console.log("✅ Voting contract deployed to:", votingAddress);

  // Deploy SimpleOracle contract
  console.log("\n📦 Deploying SimpleOracle contract...");
  const SimpleOracle = await ethers.getContractFactory("SimpleOracle");
  const simpleOracle = await SimpleOracle.deploy();
  await simpleOracle.waitForDeployment();
  const simpleOracleAddress = await simpleOracle.getAddress();
  console.log("✅ SimpleOracle deployed to:", simpleOracleAddress);

  // Deploy RewardDistributor contract
  console.log("\n📦 Deploying RewardDistributor contract...");
  const RewardDistributor = await ethers.getContractFactory("RewardDistributor");
  const rewardDistributor = await RewardDistributor.deploy(voteTokenAddress, votingAddress, ethers.parseEther("100"));
  await rewardDistributor.waitForDeployment();
  const rewardDistributorAddress = await rewardDistributor.getAddress();
  console.log("✅ RewardDistributor deployed to:", rewardDistributorAddress);

  // Set voting contract address in token contract
  console.log("\n🔗 Setting voting contract in token...");
  await voteToken.setVotingContract(votingAddress);
  console.log("✅ Voting contract set in token");

  // Set token address in voting contract
  console.log("\n🔗 Setting token contract in voting contract...");
  await voting.setTokenAddress(voteTokenAddress);
  console.log("✅ Token contract set in voting contract");

  // Set reward distributor address in voting contract
  console.log("\n🔗 Setting reward distributor contract in voting contract...");
  await voting.setRewardDistributor(rewardDistributorAddress);
  console.log("✅ Reward distributor contract set in voting contract");

  // Set oracle address in voting contract
  console.log("\n🔗 Setting oracle contract in voting contract...");
  await voting.setOracle(simpleOracleAddress);
  console.log("✅ Oracle contract set in voting contract");

  // Distribute initial tokens to deployer for testing
  console.log("\n🎁 Distributing initial tokens to deployer...");
  const initialAmount = ethers.parseEther("1000");
  await voteToken.mint(deployer.address, initialAmount);
  console.log("✅ Distributed", ethers.formatEther(initialAmount), "tokens to deployer");

  // Save deployment information
  const deploymentInfo = {
    network: "localhost",
    timestamp: new Date().toISOString(),
    contracts: {
      VoteToken: voteTokenAddress,
      Voting: votingAddress,
      SimpleOracle: simpleOracleAddress,
      RewardDistributor: rewardDistributorAddress
    },
    deployer: deployer.address
  };

  console.log("\n🎉 Deployment completed successfully!");
  console.log("==========================================");
  console.log("📊 Deployment Summary:");
  console.log("Network:", deploymentInfo.network);
  console.log("VoteToken:", deploymentInfo.contracts.VoteToken);
  console.log("Voting:", deploymentInfo.contracts.Voting);
  console.log("SimpleOracle:", deploymentInfo.contracts.SimpleOracle);
  console.log("RewardDistributor:", deploymentInfo.contracts.RewardDistributor);
  console.log("Deployer:", deploymentInfo.deployer);
  console.log("==========================================");

  // Save deployment info to file
  const fs = require("fs");
  fs.writeFileSync(
    "deployment-info.json",
    JSON.stringify(deploymentInfo, null, 2)
  );
  console.log("💾 Deployment info saved to deployment-info.json");

  return {
    voteToken,
    voting
  };
}

// We recommend this pattern to be able to use async/await everywhere
// and properly handle errors.
main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });
