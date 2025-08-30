const { expect } = require("chai");
const hre = require("hardhat");
const { ethers } = hre;

describe("RewardDistributor", function () {
  let VoteToken, voteToken;
  let Voting, voting;
  let RewardDistributor, rewardDistributor;
  let owner, addr1, addr2;

  beforeEach(async function () {
    [owner, addr1, addr2] = await ethers.getSigners();

    VoteToken = await ethers.getContractFactory("VoteToken");
    voteToken = await VoteToken.deploy();
    // In ethers v6, no need to call deployed()

    Voting = await ethers.getContractFactory("Voting");
    voting = await Voting.deploy();
    // In ethers v6, no need to call deployed()

    RewardDistributor = await ethers.getContractFactory("RewardDistributor");
    rewardDistributor = await RewardDistributor.deploy(
      voteToken.target,
      voting.target,
      ethers.parseEther("100")
    );
    // In ethers v6, no need to call deployed()

    // Set token and reward distributor in voting
    await voting.setTokenAddress(voteToken.target);
    await voting.setRewardDistributor(rewardDistributor.target);

    // Mint tokens to addr1 and addr2
    await voteToken.mint(addr1.address, ethers.parseEther("1000"));
    await voteToken.mint(addr2.address, ethers.parseEther("1000"));

    // Set voting contract in token
    await voteToken.setVotingContract(voting.target);
  });

  it("should distribute rewards proportionally to voters", async function () {
    // Submit websites
    await voting.connect(addr1).submitWebsite("https://site1.com", "Site 1");
    await voting.connect(addr2).submitWebsite("https://site2.com", "Site 2");

    // Attest user identities (required for voting)
    await voting.connect(owner).attestIdentity(addr1.address);
    await voting.connect(owner).attestIdentity(addr2.address);

    // Vote for websites
    await voteToken.connect(addr1).approve(voting.target, ethers.parseEther("100"));
    await voting.connect(addr1).vote(0, ethers.parseEther("100"));

    await voteToken.connect(addr2).approve(voting.target, ethers.parseEther("200"));
    await voting.connect(addr2).vote(1, ethers.parseEther("200"));

    // Transfer tokens to RewardDistributor for rewards
    await voteToken.transfer(rewardDistributor.target, ethers.parseEther("100"));

    // Distribute rewards for round 1, top 2 websites
    await rewardDistributor.distributeRewards(1, 2);

    // Check balances after reward distribution
    const balance1 = await voteToken.balanceOf(addr1.address);
    const balance2 = await voteToken.balanceOf(addr2.address);

    // addr1 voted 100, addr2 voted 200, total 300
    // addr1 should get ~33.33 SVT, addr2 ~66.66 SVT rewards
    expect(balance1).to.be.closeTo(ethers.parseEther("933.33"), ethers.parseEther("0.01"));
    expect(balance2).to.be.closeTo(ethers.parseEther("866.66"), ethers.parseEther("0.01"));
  });

  it("should not distribute rewards twice for the same round", async function () {
    await voteToken.transfer(rewardDistributor.target, ethers.parseEther("100"));
    await rewardDistributor.distributeRewards(1, 1);

    await expect(
      rewardDistributor.distributeRewards(1, 1)
    ).to.be.revertedWith("Rewards already distributed for this round");
  });

  it("should allow owner to withdraw tokens", async function () {
    await voteToken.transfer(rewardDistributor.target, ethers.parseEther("100"));
    const initialOwnerBalance = await voteToken.balanceOf(owner.address);

    await rewardDistributor.withdrawTokens(owner.address, ethers.parseEther("50"));

    const finalOwnerBalance = await voteToken.balanceOf(owner.address);
    expect(finalOwnerBalance - initialOwnerBalance).to.equal(ethers.parseEther("50"));
  });
});
