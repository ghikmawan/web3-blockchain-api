# web3-blockchain-api

Basic API to facilitate Web3 and Blockchain adoption

## 📋 Table Of Contents

- [Main Features](#main-features)
- [Installation](#installation)
- [Configuration](#configuration)
- [Usage](#usage)
- [API Endpoints](#api-endpoints)

## 🚀 Main Features

### Overview

This API provides basic blockchain functions. In order to make it closer to real-world example, basic functions for application in trading card games are included:

1. **Authentication & Wallet Management**
   - Wallet signature verification
   - JWT token authentication
   - Secure session management

2. **NFT Operations (ERC-721)**
   - Minting kartu sebagai NFT
   - Transfer kepemilikan
   - Query metadata kartu
   - Manajemen inventory
   - Approval dan authorization

3. **Currency Management (ERC-20)**
   - Transfer token
   - Balance checking
   - Approval untuk spending

4. **Card Randomizer & Pack Opening**
   - Random card generation
   - Rarity-based distribution
   - Supply management
   - Card pool queries

5. **Transaction Utilities**
   - Transaction status monitoring
   - Gas price estimation
   - Receipt verification

## 📦 Installation

### Prerequisites

- Node.js v18+ and npm v9+
- Wallet with private key for signing transactions
- Access to Immutable X or Ethereum RPC endpoint

### Backend Setup

```bash
# Clone or copy files
cd blockchain-api

# Install dependencies
npm install

# Copy environment template
cp .env.example .env

# Edit .env according to your configuration
nano .env

# Start server
npm start

# Or run in development mode with auto-reload on saving changes
npm run dev
```

## ⚙️ Configuration

### Environment Variables (.env)

```bash
# Blockchain RPC Endpoints
IMMUTABLE_X_RPC=https://rpc.testnet.immutable.com
ETHEREUM_RPC=https://eth-mainnet.g.alchemy.com/v2/YOUR_API_KEY

# Wallet for signing (NEVER USED WALLETS WITH BIG AMOUNT IN IT!)
PRIVATE_KEY=your_private_key_here

# API Configuration
PORT=3000
JWT_SECRET=your_secure_jwt_secret_here

# Contract Addresses (based on the deployment)
NFT_CONTRACT_ADDRESS=0x...
CURRENCY_CONTRACT_ADDRESS=0x...
RANDOMIZER_CONTRACT_ADDRESS=0x...

# CORS
ALLOWED_ORIGINS=http://localhost:*,https://yourgame.com
```

## 📚 API Endpoints

### Authentication

#### Generate Message for Signing
```http
GET /api/auth/message/:address
```

Response:
```json
{
  "success": true,
  "message": "Sign this message to authenticate..."
}
```

#### Verify Signature
```http
POST /api/auth/verify
Content-Type: application/json

{
  "address": "0x...",
  "signature": "0x...",
  "message": "Sign this message..."
}
```

Response:
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "address": "0x..."
}
```

### NFT Operations

#### Mint NFT
```http
POST /api/nft/mint
Content-Type: application/json

{
  "contractAddress": "0x...",
  "toAddress": "0x...",
  "tokenId": 1
}
```

#### Transfer NFT
```http
POST /api/nft/transfer
Content-Type: application/json

{
  "contractAddress": "0x...",
  "fromAddress": "0x...",
  "toAddress": "0x...",
  "tokenId": 1,
  "signerPrivateKey": "0x..." // Optional, use server's wallet when not provided
}
```

#### Get NFT Owner
```http
GET /api/nft/owner/:contractAddress/:tokenId
```

#### Get NFT Balance
```http
GET /api/nft/balance/:contractAddress/:ownerAddress
```

#### Get NFT Metadata
```http
GET /api/nft/metadata/:contractAddress/:tokenId
```

#### Get Owned NFTs
```http
GET /api/nft/owned/:contractAddress/:ownerAddress
```

Response:
```json
{
  "success": true,
  "owner": "0x...",
  "balance": "5",
  "tokens": [
    {
      "tokenId": "1",
      "tokenURI": "ipfs://..."
    }
  ]
}
```

#### Get Total Supply
```http
GET /api/nft/supply/:contractAddress
```

#### Approve NFT Transfer
```http
POST /api/nft/approve
Content-Type: application/json

{
  "contractAddress": "0x...",
  "toAddress": "0x...",
  "tokenId": 1,
  "signerPrivateKey": "0x..."
}
```

### Currency Operations

#### Transfer Currency
```http
POST /api/currency/transfer
Content-Type: application/json

{
  "contractAddress": "0x...",
  "toAddress": "0x...",
  "amount": 10.5,
  "signerPrivateKey": "0x..."
}
```

#### Get Currency Balance
```http
GET /api/currency/balance/:contractAddress/:ownerAddress
```

Response:
```json
{
  "success": true,
  "owner": "0x...",
  "balance": "100.5",
  "balanceRaw": "100500000000000000000"
}
```

#### Approve Currency Spending
```http
POST /api/currency/approve
Content-Type: application/json

{
  "contractAddress": "0x...",
  "spenderAddress": "0x...",
  "amount": 10.5,
  "signerPrivateKey": "0x..."
}
```

### Card Pack Operations

#### Open Card Pack
```http
POST /api/cardpack/open
Content-Type: application/json

{
  "randomizerAddress": "0x...",
  "playerAddress": "0x...",
  "paymentAmount": 0.01
}
```

Response:
```json
{
  "success": true,
  "transactionHash": "0x...",
  "player": "0x...",
  "logs": [...]
}
```

#### Get Card Pool by Rarity
```http
GET /api/cardpack/pool/:randomizerAddress/:rarity
```

Rarity values: `common`, `rare`, `legendary`

Response:
```json
{
  "success": true,
  "rarity": "rare",
  "pool": ["1", "2", "5", "8"]
}
```

#### Get Card Supply
```http
GET /api/cardpack/supply/:randomizerAddress/:cardId
```

#### Get Collection Supply
```http
GET /api/cardpack/collection-supply/:randomizerAddress
```

### Transaction Utilities

#### Get Transaction Status
```http
GET /api/transaction/:hash
```

Response:
```json
{
  "success": true,
  "status": "confirmed",
  "blockNumber": 12345678,
  "gasUsed": "21000",
  "transaction": {
    "from": "0x...",
    "to": "0x...",
    "value": "0",
    "hash": "0x..."
  }
}
```

#### Get Gas Price
```http
GET /api/gas-price
```

Response:
```json
{
  "success": true,
  "gasPrice": "20.5",
  "maxFeePerGas": "25.0",
  "maxPriorityFeePerGas": "2.0"
}
```

## 📝 Changelog

### Version 1.0.0
- Initial release

## 📄 License

MIT License - see LICENSE file for details.

**⚠️ Disclaimer**: This software is provided "as is" with no warranty. Make sure to always perform security audit before it is used in production with real funds.
