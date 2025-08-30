const { expect } = require("chai");
const { ethers } = require("hardhat");
const { parseEther } = require("ethers");

describe("SiteVote DApp", function () {
  let voteToken;
  let voting;
  let owner;
  let user1;
  let user2;

  beforeEach(async function () {
    // Get signers
    [owner, user1, user2] = await ethers.getSigners();

    // Deploy VoteToken
    const VoteToken = await ethers.getContractFactory("VoteToken");
    voteToken = await VoteToken.deploy();
    await voteToken.waitForDeployment();

    // Deploy Voting
    const Voting = await ethers.getContractFactory("Voting");
    voting = await Voting.deploy();
    await voting.waitForDeployment();

    // Set voting contract in token
    await voteToken.setVotingContract(await voting.getAddress());

    // Set token address in voting contract
    await voting.setTokenAddress(await voteToken.getAddress());

    // Distribute tokens to users for testing
    const tokenAmount = parseEther("100");
    await voteToken.mint(user1.address, tokenAmount);
    await voteToken.mint(user2.address, tokenAmount);
  });

  describe("VoteToken", function () {
    it("Should have correct name and symbol", async function () {
      expect(await voteToken.name()).to.equal("SiteVote Token");
      expect(await voteToken.symbol()).to.equal("SVT");
    });

    it("Should have correct initial supply", async function () {
      // Check initial supply before any minting
      const VoteToken = await ethers.getContractFactory("VoteToken");
      const freshToken = await VoteToken.deploy();
      await freshToken.waitForDeployment();
      
      const totalSupply = await freshToken.totalSupply();
      expect(totalSupply).to.equal(parseEther("1000000"));
    });

    it("Should allow token transfers", async function () {
      const transferAmount = parseEther("10");
      await voteToken.connect(user1).transfer(user2.address, transferAmount);

      const user2Balance = await voteToken.balanceOf(user2.address);
      expect(user2Balance).to.equal(parseEther("110")); // 100 initial + 10 transferred
    });

    it("Should allow owner to distribute rewards", async function () {
      const rewardAmount = parseEther("50");
      const initialBalance = await voteToken.balanceOf(user1.address);

      // Use the mint function (owner only) instead of distributeReward
      await voteToken.mint(user1.address, rewardAmount);

      const finalBalance = await voteToken.balanceOf(user1.address);
      expect(finalBalance).to.equal(initialBalance + rewardAmount);
    });
  });

  describe("Voting", function () {
    it("Should allow website submission", async function () {
      const websiteUrl = "https://example.com";
      const websiteDesc = "A great example website";

      await voting.connect(user1).submitWebsite(websiteUrl, websiteDesc);

      const website = await voting.getWebsite(0);
      expect(website.url).to.equal(websiteUrl);
      expect(website.description).to.equal(websiteDesc);
      expect(website.submitter).to.equal(user1.address);
    });

    it("Should prevent empty website submission", async function () {
      await expect(voting.connect(user1).submitWebsite("", "Description")).to.be.revertedWith("URL cannot be empty");

      await expect(voting.connect(user1).submitWebsite("https://example.com", "")).to.be.revertedWith("Description cannot be empty");
    });

    it("Should track website count correctly", async function () {
      expect(await voting.getWebsiteCount()).to.equal(0);

      await voting.connect(user1).submitWebsite("https://site1.com", "Site 1");
      expect(await voting.getWebsiteCount()).to.equal(1);

      await voting.connect(user2).submitWebsite("https://site2.com", "Site 2");
      expect(await voting.getWebsiteCount()).to.equal(2);
    });

    it("Should allow voting on websites", async function () {
      // Submit a website first
      await voting.connect(user1).submitWebsite("https://votable.com", "Votable site");

      // Attest user identity (required for voting)
      await voting.connect(owner).attestIdentity(user2.address);

      // Approve voting contract to spend tokens
      const voteAmount = parseEther("1");
      await voteToken.connect(user2).approve(await voting.getAddress(), voteAmount);

      // Vote on the website
      await voting.connect(user2).vote(0, voteAmount);

      const website = await voting.getWebsite(0);
      expect(website.voteCount).to.equal(voteAmount);
    });

    it("Should prevent voting below minimum amount", async function () {
      await voting.connect(user1).submitWebsite("https://test.com", "Test site");

      // Attest user identity (required for voting)
      await voting.connect(owner).attestIdentity(user2.address);

      const smallAmount = parseEther("0.5"); // Below minimum
      await expect(voting.connect(user2).vote(0, smallAmount)).to.be.revertedWith("Vote amount too low");
    });

    it("Should prevent double voting on same website", async function () {
      await voting.connect(user1).submitWebsite("https://test.com", "Test site");

      // Attest user identity (required for voting)
      await voting.connect(owner).attestIdentity(user2.address);

      const voteAmount = parseEther("1");
      await voteToken.connect(user2).approve(await voting.getAddress(), voteAmount);
      await voting.connect(user2).vote(0, voteAmount);

      await expect(voting.connect(user2).vote(0, voteAmount)).to.be.revertedWith("Already voted for this website");
    });

    it("Should return top websites", async function () {
      // Submit multiple websites
      await voting.connect(user1).submitWebsite("https://site1.com", "Site 1");
      await voting.connect(user2).submitWebsite("https://site2.com", "Site 2");
      await voting.connect(owner).submitWebsite("https://site3.com", "Site 3");

      // Attest user identities (required for voting)
      await voting.connect(owner).attestIdentity(user1.address);
      await voting.connect(owner).attestIdentity(user2.address);
      await voting.connect(owner).attestIdentity(owner.address);

      // Approve voting contract to spend tokens for each voter
      await voteToken.connect(user1).approve(await voting.getAddress(), parseEther("3"));
      await voteToken.connect(user2).approve(await voting.getAddress(), parseEther("5"));
      await voteToken.connect(owner).approve(await voting.getAddress(), parseEther("1"));

      // Vote on websites in different amounts
      await voting.connect(user1).vote(1, parseEther("3")); // Site 2 gets 3 votes
      await voting.connect(user2).vote(0, parseEther("5")); // Site 1 gets 5 votes
      await voting.connect(owner).vote(2, parseEther("1")); // Site 3 gets 1 vote

      // Get top 2 websites
      const [websiteIds, voteCounts] = await voting.getTopWebsites(2);

      // Should be sorted by vote count descending
      expect(websiteIds[0]).to.equal(0); // Site 1 has most votes (5)
      expect(websiteIds[1]).to.equal(1); // Site 2 has second most (3)
      expect(voteCounts[0]).to.equal(parseEther("5"));
      expect(voteCounts[1]).to.equal(parseEther("3"));
    });

    it("Should allow admin to deactivate websites", async function () {
      await voting.connect(user1).submitWebsite("https://bad.com", "Bad site");

      // Verify website is active initially
      let website = await voting.getWebsite(0);
      expect(website.isActive).to.be.true;

      // Deactivate as owner
      await voting.connect(owner).deactivateWebsite(0);

      // Verify website is deactivated
      website = await voting.getWebsite(0);
      expect(website.isActive).to.be.false;
    });

    it("Should prevent voting on deactivated websites", async function () {
      await voting.connect(user1).submitWebsite("https://bad.com", "Bad site");
      await voting.connect(owner).deactivateWebsite(0);

      const voteAmount = parseEther("1");
      await expect(voting.connect(user2).vote(0, voteAmount)).to.be.revertedWith("Website not active");
    });
  });

  describe("Integration", function () {
    it("Should have voting contract set in token", async function () {
      const votingContractAddress = await voteToken.votingContract();
      expect(votingContractAddress).to.equal(await voting.getAddress());
    });

    it("Should allow round management", async function () {
      const [round, startTime, endTime] = await voting.getRoundInfo();
      expect(round).to.equal(1);
      expect(endTime).to.be.gt(startTime);
    });

    it("Should allow starting new rounds", async function () {
      await voting.connect(owner).startNewRound();
      const [round] = await voting.getRoundInfo();
      expect(round).to.equal(2);
    });
  });
});
