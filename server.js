const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.get('/favicon.ico', (req, res) => res.status(204).end());
app.use(express.static(path.join(__dirname, 'public')));

// In-memory state for autonomous agent simulation
let agentState = {
  status: 'ACTIVE', // ACTIVE, PAUSED, EMERGENCY_FROZEN
  walletAddress: 'Sent7kNqBwVf8xY3mR9pL2gK4dZt1uH5vJ6cXoEwMa',
  masterColdWallet: 'Cold9xZ1LpM3wK8vY4tN2gB7dX5uH6cJ3rEwMaQp7',
  vaultTVL: 14850.40,
  solCluster: 'mainnet-beta',
  dailyCapUSD: 2500.00,
  dailySpentUSD: 420.50,
  maxSingleTxUSD: 1000.00,
  maxSlippagePercent: 0.5,
  protocols: {
    multihopper: true,
    jupiter: true,
    kamino: true,
    raydium: false,
    orca: false
  },
  assets: [
    { symbol: 'SOL', name: 'Solana', amount: 48.5, price: 198.40, value: 9622.40, change24h: 3.42, icon: '◎' },
    { symbol: 'USDC', name: 'USD Coin', amount: 3500.00, price: 1.00, value: 3500.00, change24h: 0.01, icon: '$' },
    { symbol: 'JUP', name: 'Jupiter', amount: 1250.00, price: 1.12, value: 1400.00, change24h: -1.25, icon: '♃' },
    { symbol: 'PYTH', name: 'Pyth Network', amount: 800.00, price: 0.41, value: 328.00, change24h: 2.10, icon: '⚡' }
  ],
  mandates: [
    {
      id: 'm-1',
      name: 'Automated Treasury Yield Sweep',
      description: 'Collect accrued swap fees from Kamino and auto-convert 50% to USDC',
      frequency: 'Every 6 hours',
      lastRun: '1h 14m ago',
      status: 'ACTIVE',
      targetProtocol: 'MultiHopper + Kamino'
    },
    {
      id: 'm-2',
      name: 'Multi-Hop Sub-Agent Allocation',
      description: 'Route operational gas budget (2.5 SOL) to specialized research bot',
      frequency: 'Daily at 00:00 UTC',
      lastRun: '15h ago',
      status: 'ACTIVE',
      targetProtocol: 'MultiHopper Stealth Route'
    },
    {
      id: 'm-3',
      name: 'Dynamic Volatility Circuit Breaker',
      description: 'Pause all swaps if 15m SOL price drop exceeds 5%',
      frequency: 'Continuous Oracle Feed',
      lastRun: 'Active Monitoring',
      status: 'ACTIVE',
      targetProtocol: 'Pyth + OOBE Runtime'
    }
  ],
  transactions: [
    {
      signature: '5Knp7M...9XqL',
      type: 'Multi-Hop Route',
      protocol: 'MultiHopper',
      amount: '500.00 USDC',
      status: 'CONFIRMED',
      timestamp: '12 mins ago',
      slot: 304891204
    },
    {
      signature: '3Zbt2Y...4WvN',
      type: 'Liquidity Rebalance',
      protocol: 'Kamino',
      amount: '5.20 SOL',
      status: 'CONFIRMED',
      timestamp: '1h 14m ago',
      slot: 304888910
    },
    {
      signature: '8RqL4P...1TmB',
      type: 'DCA Swap',
      protocol: 'Jupiter',
      amount: '250.00 USDC -> 1.26 SOL',
      status: 'CONFIRMED',
      timestamp: '3h 40m ago',
      slot: 304882100
    }
  ]
};

// API Endpoints
app.get('/api/agent/status', (req, res) => {
  res.json({ success: true, data: agentState });
});

app.post('/api/agent/guardrails', (req, res) => {
  const { dailyCapUSD, maxSingleTxUSD, maxSlippagePercent, protocols } = req.body;
  if (dailyCapUSD !== undefined) agentState.dailyCapUSD = Number(dailyCapUSD);
  if (maxSingleTxUSD !== undefined) agentState.maxSingleTxUSD = Number(maxSingleTxUSD);
  if (maxSlippagePercent !== undefined) agentState.maxSlippagePercent = Number(maxSlippagePercent);
  if (protocols) agentState.protocols = { ...agentState.protocols, ...protocols };

  // Log guardrail update
  agentState.transactions.unshift({
    signature: 'GuardrailUpdate_' + Date.now().toString(36),
    type: 'Security Policy Update',
    protocol: 'OOBE Guardrail',
    amount: `Cap: $${agentState.dailyCapUSD} | MaxTx: $${agentState.maxSingleTxUSD}`,
    status: 'CONFIRMED',
    timestamp: 'Just now',
    slot: 304892000 + Math.floor(Math.random() * 100)
  });

  res.json({ success: true, message: 'Guardrails successfully updated', data: agentState });
});

app.post('/api/agent/routes/simulate', (req, res) => {
  const { sourceToken, amount, hops, destinationWallets } = req.body;
  const numHops = hops || 2;
  const simulatedFeeSOL = (0.00025 * numHops).toFixed(5);
  const trmRiskScore = 'LOW_RISK (Passed 100%)';

  res.json({
    success: true,
    simulation: {
      sourceToken: sourceToken || 'USDC',
      amount: Number(amount) || 250,
      estimatedNetworkFeeSOL: simulatedFeeSOL,
      protocolFeeMultiHopperUSD: (Number(amount || 250) * 0.0025).toFixed(2),
      trmCompliance: trmRiskScore,
      hopsSequence: [
        { hop: 1, action: 'Initial Vault Unbundle', delaySeconds: 0, status: 'READY' },
        { hop: 2, action: 'MultiHopper Smart Contract Hop (TRM Verified)', delaySeconds: 15, status: 'READY' },
        { hop: 3, action: 'Dispatched to Sub-Agent Vault', delaySeconds: 30, status: 'READY' }
      ]
    }
  });
});

app.post('/api/agent/routes/execute', (req, res) => {
  if (agentState.status === 'EMERGENCY_FROZEN') {
    return res.status(403).json({ success: false, error: 'Agent is FROZEN. All outgoing transfers blocked.' });
  }

  const { amountUSD, recipientLabel } = req.body;
  const amount = Number(amountUSD) || 300;

  if (amount > agentState.maxSingleTxUSD) {
    return res.status(400).json({
      success: false,
      error: `Transaction exceeds Max Single Tx limit ($${agentState.maxSingleTxUSD})`
    });
  }

  if (agentState.dailySpentUSD + amount > agentState.dailyCapUSD) {
    return res.status(400).json({
      success: false,
      error: `Transaction exceeds Daily Spending Cap ($${agentState.dailyCapUSD})`
    });
  }

  agentState.dailySpentUSD += amount;
  const txSig = 'MH_' + Math.random().toString(36).substring(2, 8).toUpperCase() + '...' + Math.random().toString(36).substring(2, 6).toUpperCase();

  const newTx = {
    signature: txSig,
    type: 'MultiHopper Autonomous Route',
    protocol: 'MultiHopper',
    amount: `${amount.toFixed(2)} USDC -> ${recipientLabel || 'Operational Vault'}`,
    status: 'CONFIRMED',
    timestamp: 'Just now',
    slot: 304892410
  };

  agentState.transactions.unshift(newTx);

  res.json({
    success: true,
    message: 'Route executed successfully on Solana mainnet via MultiHopper',
    transaction: newTx,
    updatedSpent: agentState.dailySpentUSD
  });
});

app.post('/api/agent/emergency-freeze', (req, res) => {
  agentState.status = 'EMERGENCY_FROZEN';
  agentState.transactions.unshift({
    signature: 'CIRCUIT_BREAKER_TRIGGERED',
    type: 'EMERGENCY SHUTDOWN',
    protocol: 'OOBE Sentinel Safety',
    amount: 'ALL PERMISSIONS REVOKED',
    status: 'EXECUTED',
    timestamp: 'Just now',
    slot: 304892999
  });

  res.json({
    success: true,
    message: 'EMERGENCY CIRCUIT BREAKER ACTIVATED: All agent keys revoked. Pending transactions terminated.',
    status: agentState.status
  });
});

app.post('/api/agent/resume', (req, res) => {
  agentState.status = 'ACTIVE';
  agentState.transactions.unshift({
    signature: 'AGENT_RESUMED_BY_MASTER',
    type: 'System Resumed',
    protocol: 'OOBE Sentinel Safety',
    amount: 'Operational permissions restored',
    status: 'CONFIRMED',
    timestamp: 'Just now',
    slot: 304893100
  });

  res.json({ success: true, message: 'Agent resumed successfully', status: agentState.status });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Solana Sentinel Agent running on http://localhost:${PORT}`);
  });
}

module.exports = app;
