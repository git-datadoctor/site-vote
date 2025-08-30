const { expect } = require("chai");
const hre = require("hardhat");
const { ethers } = hre;

describe("VoteToken Deployment Test", function () {
  it("should deploy VoteToken successfully", async function () {
    const [owner] = await ethers.getSigners();

    const VoteToken = await ethers.getContractFactory("VoteToken");
    const voteToken = await VoteToken.deploy();

    console.log("Contract deployed:", voteToken.address);
    console.log("Contract target:", voteToken.target);

    expect(voteToken.target).to.not.be.undefined;
    expect(await voteToken.name()).to.equal("SiteVote Token");
    expect(await voteToken.symbol()).to.equal("SVT");
  });
});
