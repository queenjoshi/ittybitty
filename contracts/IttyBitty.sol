// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ERC721Royalty} from "@openzeppelin/contracts/token/ERC721/extensions/ERC721Royalty.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

import {EnumerableSet} from "@openzeppelin/contracts/utils/structs/EnumerableSet.sol";
import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import {SafeERC20,IERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

contract IttyBitty is ERC721Royalty, Ownable2Step, ReentrancyGuard {
    uint256 public MINT_PRICE = 0.025 ether;
    uint256 public HOUSE_LIMIT = 200;
    address payable public immutable treasury;
    uint256 public totalSupply;
    uint256 public houseMinted;
    string public metadataRoot;
    bool public mintOpen;
    uint256 public maxSupply;

    error MintClosed();
    error SoldOut();
    event MintOpenSet(bool open);
    event MaxSupplySet(uint256 maxSupply);
    event MetadataRootSet(string root);

    uint256 public expansionPrice = 0.025 ether;
    uint256 public restylePrice = 50 ether;
    uint96 public royaltyBps = 500;
    bool public mintPaused;
    bool public stylingPaused;

    event PricesChanged(uint256 mintPrice, uint256 expansion, uint256 restyle);
    event RoyaltyChanged(uint96 basisPoints);
    event HouseLimitChanged(uint256 limit);
    event PauseChanged(bool minting, bool styling);

    function setPrices(uint256 mintPrice, uint256 expansion, uint256 restyle) external onlyOwner {
        require(mintPrice>0 && expansion>0 && expansion<=type(uint256).max/3 && restyle>0,"Invalid price");
        MINT_PRICE=mintPrice;
        expansionPrice=expansion;
        restylePrice=restyle;
        emit PricesChanged(mintPrice,expansion,restyle);
    }

    function setRoyalty(uint96 basisPoints) external onlyOwner {
        _setDefaultRoyalty(treasury,basisPoints);
        royaltyBps=basisPoints;
        emit RoyaltyChanged(basisPoints);
    }

    function setHouseLimit(uint256 limit) external onlyOwner {
        require(limit>=houseMinted,"Below minted count");
        HOUSE_LIMIT=limit;
        emit HouseLimitChanged(limit);
    }

    function setMintOpen(bool open) external onlyOwner {
        mintOpen = open;
        emit MintOpenSet(open);
    }

    function setMaxSupply(uint256 supplyCap) external onlyOwner {
        if (supplyCap != 0 && supplyCap < totalSupply) revert InvalidConfiguration();
        maxSupply = supplyCap;
        emit MaxSupplySet(supplyCap);
    }

    function setMetadataRoot(string memory root) external onlyOwner {
        bytes memory uri = bytes(root);
        if (uri.length == 0 || uri[uri.length - 1] != bytes1("/")) revert InvalidConfiguration();
        metadataRoot = root;
        emit MetadataRootSet(root);
    }

    function setPaused(bool minting,bool styling) external onlyOwner {
        mintPaused=minting;
        stylingPaused=styling;
        emit PauseChanged(minting,styling);
    }

    error InvalidConfiguration();
    error WrongPrice();
    error HouseSoldOut();
    error PaymentFailed();

    event Minted(address indexed recipient, uint256 indexed tokenId, bool house);
    event Withdrawn(address indexed treasury, uint256 amount);

    constructor(address manager, address payable payout, string memory root, uint256 supplyCap)
        ERC721("Itty Bitty", "ITTY") Ownable(manager)
    {
        bytes memory uri = bytes(root);
        if (payout == address(0) || payout == address(this) || uri.length == 0 ||
            uri[uri.length - 1] != bytes1("/")) revert InvalidConfiguration();
        metadataRoot = root;
        maxSupply = supplyCap;
        treasury = payout;
        _setDefaultRoyalty(payout, 500);
    }

    using EnumerableSet for EnumerableSet.UintSet;
    using SafeERC20 for IERC20;

    mapping(address => EnumerableSet.UintSet) private inventory;
    struct Style { string regular; bytes32[3] packs; uint256 revision; }
    mapping(uint256 => Style) private designs;
    mapping(uint256 => uint256) public passes;
    IERC20 public king;
    IERC20 public queen;
    event Styled(uint256 indexed id, uint256 revision);
    event Configured(address king, address queen);
    event PassGranted(uint256 indexed id);

    // One-time activation. Prices below use whole tokens with 18 decimals.
    function configure(address k, address q) external onlyOwner {
        if (address(king)!=address(0) || k==q || k.code.length==0 || q.code.length==0 ||
            IERC20Metadata(k).decimals()!=18 || IERC20Metadata(q).decimals()!=18) revert InvalidConfiguration();
        king=IERC20(k);
        queen=IERC20(q);
        emit Configured(k,q);
    }

    function _update(address to,uint256 id,address auth) internal override returns(address from) {
        from=super._update(to,id,auth);
        if(from!=address(0)) inventory[from].remove(id);
        if(to!=address(0)) inventory[to].add(id);
    }

    function tokenAt(address holder,uint256 index) external view returns(uint256) {
        return inventory[holder].at(index);
    }

    function styleOf(uint256 id) external view returns(string memory,bytes32[3] memory,uint256) {
        _requireOwned(id);
        Style storage s=designs[id];
        return (s.regular,s.packs,s.revision);
    }

    function grantPass(uint256 id) external onlyOwner {
        _requireOwned(id);
        passes[id]++;
        emit PassGranted(id);
    }

    // Each newly applied expansion is bought and used in one transaction.
    function quote(uint256 id,string calldata regular,bytes32[3] calldata packs)
        public view returns(uint256 ethCost,bool usePass,bool useCoins) {
        _requireOwned(id);
        Style storage s=designs[id];
        require(bytes(regular).length>0 && bytes(regular).length<=1350,"Invalid look");
        bool changed=keccak256(bytes(s.regular))!=keccak256(bytes(regular));
        for(uint256 i; i<3; ++i) {
            if(packs[i]==s.packs[i]) continue;
            changed=true;
            if(packs[i]!=bytes32(0)) ethCost+=expansionPrice;
        }
        require(changed,"Already saved");
        bool restyle=s.revision!=0 && (ethCost==0 || keccak256(bytes(s.regular))!=keccak256(bytes(regular)));
        usePass=restyle && passes[id]!=0;
        useCoins=restyle && !usePass;
    }

    function save(uint256 id,string calldata regular,bytes32[3] calldata packs,uint256 revision,bool expectPass,uint256 expectedCoins)
        external payable nonReentrant {
        require(!stylingPaused && address(king)!=address(0) && ownerOf(id)==msg.sender,"Unavailable");
        Style storage s=designs[id];
        require(s.revision==revision,"Refresh look");
        (uint256 cost,bool usePass,bool useCoins)=quote(id,regular,packs);
        if(msg.value!=cost || expectPass!=usePass) revert WrongPrice();
        if(expectedCoins!=(useCoins?restylePrice:0)) revert WrongPrice();
        if(usePass) passes[id]--;
        if(useCoins){
            king.safeTransferFrom(msg.sender,treasury,expectedCoins);
            queen.safeTransferFrom(msg.sender,treasury,expectedCoins);
        }
        require(ownerOf(id)==msg.sender,"Owner changed");
        s.regular=regular;
        s.packs=packs;
        emit Styled(id,++s.revision);
    }

    function mint() external payable nonReentrant returns (uint256) {
        if(address(king)==address(0)) revert InvalidConfiguration();
        if (!mintOpen) revert MintClosed();
        if (msg.value != MINT_PRICE) revert WrongPrice();
        return _issue(msg.sender, false);
    }

    function houseMint(address recipient) external onlyOwner nonReentrant returns (uint256) {
        if (houseMinted >= HOUSE_LIMIT) revert HouseSoldOut();
        ++houseMinted;
        return _issue(recipient, true);
    }

    function _issue(address recipient, bool house) private returns (uint256 tokenId) {
        require(!mintPaused,"Minting paused");
        if (maxSupply != 0 && totalSupply >= maxSupply) revert SoldOut();
        tokenId = ++totalSupply;
        _safeMint(recipient, tokenId);
        emit Minted(recipient, tokenId, house);
    }

    // Anyone can trigger payout. The destination is fixed at deployment.
    function withdraw() external nonReentrant {
        uint256 amount = address(this).balance;
        if (amount == 0) revert PaymentFailed();
        (bool sent,) = treasury.call{value: amount}("");
        if (!sent) revert PaymentFailed();
        emit Withdrawn(treasury, amount);
    }

    function _baseURI() internal view override returns (string memory) {
        return metadataRoot;
    }
}
