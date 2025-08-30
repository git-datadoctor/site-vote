// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Counters.sol";

contract AchievementNFT is ERC721, ERC721URIStorage, Ownable {
    using Counters for Counters.Counter;
    Counters.Counter private _tokenIdCounter;

    struct Achievement {
        string name;
        string description;
        string imageURI;
        uint256 rarity; // 1-5 scale
    }

    mapping(uint256 => Achievement) public achievements;
    mapping(address => uint256[]) public userNFTs;
    mapping(string => bool) public achievementExists;

    event NFTMinted(address indexed recipient, uint256 indexed tokenId, string achievementName);
    event AchievementCreated(string name, uint256 rarity);

    constructor() ERC721("SiteVote Achievement", "SVNFT") {}

    /**
     * @dev Create a new achievement type
     * @param _name Achievement name
     * @param _description Achievement description
     * @param _imageURI IPFS URI for achievement image
     * @param _rarity Rarity level (1-5)
     */
    function createAchievement(
        string memory _name,
        string memory _description,
        string memory _imageURI,
        uint256 _rarity
    ) external onlyOwner {
        require(!achievementExists[_name], "Achievement already exists");
        require(_rarity >= 1 && _rarity <= 5, "Rarity must be between 1-5");

        achievementExists[_name] = true;
        emit AchievementCreated(_name, _rarity);
    }

    /**
     * @dev Mint NFT for a specific achievement
     * @param _recipient Address to receive the NFT
     * @param _achievementName Name of the achievement
     */
    function mintAchievement(address _recipient, string memory _achievementName) external onlyOwner {
        require(achievementExists[_achievementName], "Achievement does not exist");
        require(_recipient != address(0), "Invalid recipient address");

        uint256 tokenId = _tokenIdCounter.current();
        _tokenIdCounter.increment();

        _safeMint(_recipient, tokenId);

        // Set token URI (would typically be IPFS metadata)
        string memory tokenURI = string(abi.encodePacked("ipfs://", _achievementName, "/", Strings.toString(tokenId)));
        _setTokenURI(tokenId, tokenURI);

        userNFTs[_recipient].push(tokenId);

        emit NFTMinted(_recipient, tokenId, _achievementName);
    }

    /**
     * @dev Get all NFTs owned by a user
     * @param _user Address of the user
     */
    function getUserNFTs(address _user) external view returns (uint256[] memory) {
        return userNFTs[_user];
    }

    /**
     * @dev Get NFT count for a user
     * @param _user Address of the user
     */
    function getUserNFTCount(address _user) external view returns (uint256) {
        return userNFTs[_user].length;
    }

    /**
     * @dev Burn NFT (for special cases)
     * @param _tokenId Token ID to burn
     */
    function burnNFT(uint256 _tokenId) external {
        require(ownerOf(_tokenId) == msg.sender, "Not the owner");
        _burn(_tokenId);
    }

    // Override functions
    function _burn(uint256 tokenId) internal override(ERC721, ERC721URIStorage) {
        super._burn(tokenId);
    }

    function tokenURI(uint256 tokenId) public view override(ERC721, ERC721URIStorage) returns (string memory) {
        return super.tokenURI(tokenId);
    }

    function supportsInterface(bytes4 interfaceId) public view override(ERC721, ERC721URIStorage) returns (bool) {
        return super.supportsInterface(interfaceId);
    }
}
