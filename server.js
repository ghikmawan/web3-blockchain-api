const express = require('express');
const cors = require('cors');
const { ethers } = require('ethers');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Provide Configuration
const IMMUTABLE_X_RPC = process.env.IMMUTABLE_X_RPC || 'https://rpc.testnet.immutable.com';
const ETHEREUM_RPC = process.env.ETHEREUM_RPC || 'https://eth-mainnet.g.alchemy.com/v2/YOUR_API_KEY';

const provider = new ethers.JsonRpcProvider(IMMUTABLE_X_RPC);
const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);

// ABI for NFT Contract (ERC-721)
const NFT_ABI = [
    "function mint(address to, uint256 tokenId) public",
    "function transferFrom(address from, address to, uint256 tokenId) public",
    "function ownerOf(uint256 tokenId) public view returns (address)",
    "function balanceOf(address owner) public view returns (uint256)",
    "function tokenURI(uint256 tokenId) public view returns (string)",
    "function approve(address to, uint256 tokenId) public",
    "function getApproved(uint256 tokenId) public view returns (address)",
    "function setApprovalForAll(address operator, bool approved) public",
    "function isApprovedForAll(address owner, address operator) public view returns (bool)",
    "function totalSupply() public view returns (uint256)",
    "function tokenOfOwnerByIndex(address owner, uint256 index) public view returns (uint256)"
];

// ABI for Currency Contract (ERC-20)
const CURRENCY_ABI = [
    "function transfer(address to, uint256 amount) public returns (bool)",
    "function transferFrom(address from, address to, uint256 amount) public returns (bool)",
    "function balanceOf(address account) public view returns (uint256)",
    "function approve(address spender, uint256 amount) public returns (bool)",
    "function allowance(address owner, address spender) public view returns (uint256)",
    "function totalSupply() public view returns (uint256)",
    "function decimals() public view returns (uint8)"
];

// ABI for Randomizer Contract
const RANDOMIZER_ABI = [
    "function generateRandomCard(address player) public returns (uint256)",
    "function getRarityFromRandom(uint256 randomNumber) public view returns (string)",
    "function getCardPool(string rarity) public view returns (uint256[])",
    "function getCardSupply(uint256 cardId) public view returns (uint256)",
    "function checkCollectionSupply() public view returns (uint256)"
];

// ================== AUTHENTICATION ==================

/**
 * Verify wallet signature
 */
app.post('/api/auth/verify', async (req, res) => {
    try {
        const { address, signature, message } = req.body;
        
        const recoveredAddress = ethers.verifyMessage(message, signature);
        
        if (recoveredAddress.toLowerCase() === address.toLowerCase()) {
            // Generate JWT token or session token
            const token = generateAuthToken(address);
            res.json({ 
                success: true, 
                token,
                address: recoveredAddress 
            });
        } else {
            res.status(401).json({ 
                success: false, 
                error: 'Invalid signature' 
            });
        }
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

/**
 * Generate message for signing
 */
app.get('/api/auth/message/:address', (req, res) => {
    const { address } = req.params;
    const nonce = Math.floor(Math.random() * 1000000);
    const message = `Sign this message to authenticate with TCG Game.\n\nAddress: ${address}\nNonce: ${nonce}`;
    
    res.json({ 
        success: true, 
        message 
    });
});

// ================== NFT CONTRACT FUNCTIONS ==================

/**
 * Mint new NFT
 */
app.post('/api/nft/mint', async (req, res) => {
    try {
        const { contractAddress, toAddress, tokenId, metadata } = req.body;
        
        const contract = new ethers.Contract(contractAddress, NFT_ABI, wallet);
        
        // Mint NFT
        const tx = await contract.mint(toAddress, tokenId);
        const receipt = await tx.wait();
        
        res.json({
            success: true,
            transactionHash: receipt.hash,
            tokenId,
            blockNumber: receipt.blockNumber
        });
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

/**
 * Transfer NFT
 */
app.post('/api/nft/transfer', async (req, res) => {
    try {
        const { contractAddress, fromAddress, toAddress, tokenId, signerPrivateKey } = req.body;
        
        // Create wallet from sender's private key
        const signer = signerPrivateKey 
            ? new ethers.Wallet(signerPrivateKey, provider)
            : wallet;
        
        const contract = new ethers.Contract(contractAddress, NFT_ABI, signer);
        
        const tx = await contract.transferFrom(fromAddress, toAddress, tokenId);
        const receipt = await tx.wait();
        
        res.json({
            success: true,
            transactionHash: receipt.hash,
            from: fromAddress,
            to: toAddress,
            tokenId,
            blockNumber: receipt.blockNumber
        });
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

/**
 * Get NFT owner
 */
app.get('/api/nft/owner/:contractAddress/:tokenId', async (req, res) => {
    try {
        const { contractAddress, tokenId } = req.params;
        
        const contract = new ethers.Contract(contractAddress, NFT_ABI, provider);
        const owner = await contract.ownerOf(tokenId);
        
        res.json({
            success: true,
            tokenId,
            owner
        });
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

/**
 * Get NFT balance
 */
app.get('/api/nft/balance/:contractAddress/:ownerAddress', async (req, res) => {
    try {
        const { contractAddress, ownerAddress } = req.params;
        
        const contract = new ethers.Contract(contractAddress, NFT_ABI, provider);
        const balance = await contract.balanceOf(ownerAddress);
        
        res.json({
            success: true,
            owner: ownerAddress,
            balance: balance.toString()
        });
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

/**
 * Get NFT metadata
 */
app.get('/api/nft/metadata/:contractAddress/:tokenId', async (req, res) => {
    try {
        const { contractAddress, tokenId } = req.params;
        
        const contract = new ethers.Contract(contractAddress, NFT_ABI, provider);
        const tokenURI = await contract.tokenURI(tokenId);
        
        // Fetch metadata from URI
        const response = await fetch(tokenURI);
        const metadata = await response.json();
        
        res.json({
            success: true,
            tokenId,
            tokenURI,
            metadata
        });
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

/**
 * Get all NFTs owned by a user
 */
app.get('/api/nft/owned/:contractAddress/:ownerAddress', async (req, res) => {
    try {
        const { contractAddress, ownerAddress } = req.params;
        
        const contract = new ethers.Contract(contractAddress, NFT_ABI, provider);
        const balance = await contract.balanceOf(ownerAddress);
        
        const tokens = [];
        for (let i = 0; i < balance; i++) {
            const tokenId = await contract.tokenOfOwnerByIndex(ownerAddress, i);
            const tokenURI = await contract.tokenURI(tokenId);
            
            tokens.push({
                tokenId: tokenId.toString(),
                tokenURI
            });
        }
        
        res.json({
            success: true,
            owner: ownerAddress,
            balance: balance.toString(),
            tokens
        });
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

/**
 * Get total supply NFT
 */
app.get('/api/nft/supply/:contractAddress', async (req, res) => {
    try {
        const { contractAddress } = req.params;
        
        const contract = new ethers.Contract(contractAddress, NFT_ABI, provider);
        const totalSupply = await contract.totalSupply();
        
        res.json({
            success: true,
            totalSupply: totalSupply.toString()
        });
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

/**
 * Approve NFT transfer
 */
app.post('/api/nft/approve', async (req, res) => {
    try {
        const { contractAddress, toAddress, tokenId, signerPrivateKey } = req.body;
        
        const signer = signerPrivateKey 
            ? new ethers.Wallet(signerPrivateKey, provider)
            : wallet;
        
        const contract = new ethers.Contract(contractAddress, NFT_ABI, signer);
        
        const tx = await contract.approve(toAddress, tokenId);
        const receipt = await tx.wait();
        
        res.json({
            success: true,
            transactionHash: receipt.hash,
            approved: toAddress,
            tokenId
        });
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

// ================== CURRENCY CONTRACT FUNCTIONS ==================

/**
 * Transfer currency token
 */
app.post('/api/currency/transfer', async (req, res) => {
    try {
        const { contractAddress, toAddress, amount, signerPrivateKey } = req.body;
        
        const signer = signerPrivateKey 
            ? new ethers.Wallet(signerPrivateKey, provider)
            : wallet;
        
        const contract = new ethers.Contract(contractAddress, CURRENCY_ABI, signer);
        
        const tx = await contract.transfer(toAddress, ethers.parseUnits(amount.toString(), 18));
        const receipt = await tx.wait();
        
        res.json({
            success: true,
            transactionHash: receipt.hash,
            to: toAddress,
            amount
        });
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

/**
 * Get currency balance
 */
app.get('/api/currency/balance/:contractAddress/:ownerAddress', async (req, res) => {
    try {
        const { contractAddress, ownerAddress } = req.params;
        
        const contract = new ethers.Contract(contractAddress, CURRENCY_ABI, provider);
        const balance = await contract.balanceOf(ownerAddress);
        const decimals = await contract.decimals();
        
        res.json({
            success: true,
            owner: ownerAddress,
            balance: ethers.formatUnits(balance, decimals),
            balanceRaw: balance.toString()
        });
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

/**
 * Approve currency spending
 */
app.post('/api/currency/approve', async (req, res) => {
    try {
        const { contractAddress, spenderAddress, amount, signerPrivateKey } = req.body;
        
        const signer = signerPrivateKey 
            ? new ethers.Wallet(signerPrivateKey, provider)
            : wallet;
        
        const contract = new ethers.Contract(contractAddress, CURRENCY_ABI, signer);
        
        const tx = await contract.approve(spenderAddress, ethers.parseUnits(amount.toString(), 18));
        const receipt = await tx.wait();
        
        res.json({
            success: true,
            transactionHash: receipt.hash,
            spender: spenderAddress,
            amount
        });
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

// ================== RANDOMIZER & CARD PACK ==================

/**
 * Generate random card
 */
app.post('/api/cardpack/open', async (req, res) => {
    try {
        const { randomizerAddress, playerAddress, paymentAmount } = req.body;
        
        const contract = new ethers.Contract(randomizerAddress, RANDOMIZER_ABI, wallet);
        
        // Generate random card
        const tx = await contract.generateRandomCard(playerAddress);
        const receipt = await tx.wait();
        
        // Parse event logs untuk mendapatkan cardId yang di-mint
        const logs = receipt.logs;
        
        res.json({
            success: true,
            transactionHash: receipt.hash,
            player: playerAddress,
            logs: logs.map(log => ({
                topics: log.topics,
                data: log.data
            }))
        });
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

/**
 * Get card pool by rarity
 */
app.get('/api/cardpack/pool/:randomizerAddress/:rarity', async (req, res) => {
    try {
        const { randomizerAddress, rarity } = req.params;
        
        const contract = new ethers.Contract(randomizerAddress, RANDOMIZER_ABI, provider);
        const pool = await contract.getCardPool(rarity);
        
        res.json({
            success: true,
            rarity,
            pool: pool.map(id => id.toString())
        });
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

/**
 * Get card supply
 */
app.get('/api/cardpack/supply/:randomizerAddress/:cardId', async (req, res) => {
    try {
        const { randomizerAddress, cardId } = req.params;
        
        const contract = new ethers.Contract(randomizerAddress, RANDOMIZER_ABI, provider);
        const supply = await contract.getCardSupply(cardId);
        
        res.json({
            success: true,
            cardId,
            supply: supply.toString()
        });
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

/**
 * Check collection supply
 */
app.get('/api/cardpack/collection-supply/:randomizerAddress', async (req, res) => {
    try {
        const { randomizerAddress } = req.params;
        
        const contract = new ethers.Contract(randomizerAddress, RANDOMIZER_ABI, provider);
        const supply = await contract.checkCollectionSupply();
        
        res.json({
            success: true,
            totalSupply: supply.toString()
        });
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

// ================== TRANSACTION UTILITIES ==================

/**
 * Get transaction status
 */
app.get('/api/transaction/:hash', async (req, res) => {
    try {
        const { hash } = req.params;
        
        const receipt = await provider.getTransactionReceipt(hash);
        const transaction = await provider.getTransaction(hash);
        
        if (!receipt) {
            res.json({
                success: true,
                status: 'pending',
                transaction: transaction ? {
                    from: transaction.from,
                    to: transaction.to,
                    value: transaction.value.toString(),
                    hash: transaction.hash
                } : null
            });
        } else {
            res.json({
                success: true,
                status: receipt.status === 1 ? 'confirmed' : 'failed',
                blockNumber: receipt.blockNumber,
                gasUsed: receipt.gasUsed.toString(),
                transaction: {
                    from: transaction.from,
                    to: transaction.to,
                    value: transaction.value.toString(),
                    hash: transaction.hash
                }
            });
        }
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

/**
 * Get gas price estimate
 */
app.get('/api/gas-price', async (req, res) => {
    try {
        const feeData = await provider.getFeeData();
        
        res.json({
            success: true,
            gasPrice: feeData.gasPrice ? ethers.formatUnits(feeData.gasPrice, 'gwei') : null,
            maxFeePerGas: feeData.maxFeePerGas ? ethers.formatUnits(feeData.maxFeePerGas, 'gwei') : null,
            maxPriorityFeePerGas: feeData.maxPriorityFeePerGas ? ethers.formatUnits(feeData.maxPriorityFeePerGas, 'gwei') : null
        });
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

// ================== HELPER FUNCTIONS ==================

function generateAuthToken(address) {
    // Implement JWT or simple token
    // Use a library like jsonwebtoken for production
    const jwt = require('jsonwebtoken');
    return jwt.sign(
        { address }, 
        process.env.JWT_SECRET || 'your-secret-key',
        { expiresIn: '24h' }
    );
}

// ================== SERVER ==================

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`🚀 Blockchain API Server running on port ${PORT}`);
    console.log(`📡 Connected to: ${IMMUTABLE_X_RPC}`);
});

module.exports = app;
