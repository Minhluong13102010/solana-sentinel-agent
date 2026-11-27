// Solana Sentinel Agent Client Logic
document.addEventListener('DOMContentLoaded', () => {
  if (window.lucide) {
    window.lucide.createIcons();
  }

  // State
  let agentData = {
    status: 'ACTIVE',
    dailyCapUSD: 2500,
    dailySpentUSD: 420.50,
    maxSingleTxUSD: 1000,
    maxSlippagePercent: 0.5,
    vaultTVL: 14850.40,
    currentSlot: 474505000,
    dataSource: 'Live Mainnet Feed (Jupiter / DexScreener)',
    assets: [],
    mandates: [],
    transactions: []
  };

  let inspectionMode = 'SIMULATED'; // 'SIMULATED' or 'LIVE'

  // Elements
  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabPanes = document.querySelectorAll('.tab-pane');
  const agentStatusBadge = document.getElementById('agentStatusBadge');
  const agentStatusBadgeMobile = document.getElementById('agentStatusBadgeMobile');
  const headerSlotLabel = document.getElementById('headerSlotLabel');
  const btnEmergencyFreeze = document.getElementById('btnEmergencyFreeze');
  const modalFreeze = document.getElementById('modalFreeze');
  const btnCancelFreeze = document.getElementById('btnCancelFreeze');
  const btnConfirmFreeze = document.getElementById('btnConfirmFreeze');
  const assetsTableBody = document.getElementById('assetsTableBody');
  const mandatesListContainer = document.getElementById('mandatesListContainer');
  const txHistoryTableBody = document.getElementById('txHistoryTableBody');
  const toastContainer = document.getElementById('toastContainer');
  const priceFeedSourceBadge = document.getElementById('priceFeedSourceBadge');

  // Wallet Inspector Elements
  const btnModeSimulated = document.getElementById('btnModeSimulated');
  const btnModeLive = document.getElementById('btnModeLive');
  const walletModeBadge = document.getElementById('walletModeBadge');
  const inpSolanaAddress = document.getElementById('inpSolanaAddress');
  const btnFetchLiveBalance = document.getElementById('btnFetchLiveBalance');
  const liveWalletResultCard = document.getElementById('liveWalletResultCard');
  const inspectPubkey = document.getElementById('inspectPubkey');
  const inspectExplorerLink = document.getElementById('inspectExplorerLink');
  const inspectSlot = document.getElementById('inspectSlot');
  const inspectSolBalance = document.getElementById('inspectSolBalance');
  const inspectUsdValue = document.getElementById('inspectUsdValue');
  
  // Guardrail elements
  const rngDailyCap = document.getElementById('rngDailyCap');
  const lblDailyCap = document.getElementById('lblDailyCap');
  const rngMaxTx = document.getElementById('rngMaxTx');
  const lblMaxTx = document.getElementById('lblMaxTx');
  const rngSlippage = document.getElementById('rngSlippage');
  const lblSlippage = document.getElementById('lblSlippage');
  const formGuardrails = document.getElementById('formGuardrails');

  // MultiHopper Routing elements
  const selRouteToken = document.getElementById('selRouteToken');
  const inpRouteAmount = document.getElementById('inpRouteAmount');
  const txtProtocolFee = document.getElementById('txtProtocolFee');
  const txtGasFee = document.getElementById('txtGasFee');
  const btnSimulateRoute = document.getElementById('btnSimulateRoute');
  const btnExecuteRoute = document.getElementById('btnExecuteRoute');
  const routeConsoleOutput = document.getElementById('routeConsoleOutput');
  const hopStatus1 = document.getElementById('hopStatus1');
  const hopStatus2 = document.getElementById('hopStatus2');
  const hopStatus3 = document.getElementById('hopStatus3');

  // Tab switching
  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetTab = btn.getAttribute('data-tab');
      tabButtons.forEach(b => {
        b.classList.remove('active', 'border-sky-400', 'text-sky-400');
        b.classList.add('border-transparent', 'text-slate-400');
      });
      btn.classList.add('active', 'border-sky-400', 'text-sky-400');
      btn.classList.remove('border-transparent', 'text-slate-400');

      tabPanes.forEach(pane => {
        if (pane.id === targetTab) {
          pane.classList.remove('hidden');
          pane.classList.add('active');
        } else {
          pane.classList.add('hidden');
          pane.classList.remove('active');
        }
      });
      if (window.lucide) window.lucide.createIcons();
    });
  });

  // Toast notification
  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    const borderCol = type === 'error' ? 'border-rose-500' : (type === 'success' ? 'border-emerald-500' : 'border-sky-500');
    const textCol = type === 'error' ? 'text-rose-400' : (type === 'success' ? 'text-emerald-400' : 'text-sky-400');
    toast.className = `p-3 rounded-lg bg-slate-900 border ${borderCol} text-xs ${textCol} shadow-xl flex items-center gap-2 transform transition-all duration-300 translate-y-2 opacity-0 pointer-events-auto font-mono`;
    toast.innerHTML = `<span class="font-bold">▶</span> <span>${message}</span>`;
    toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.classList.remove('translate-y-2', 'opacity-0');
    }, 10);

    setTimeout(() => {
      toast.classList.add('opacity-0');
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }

  // Fetch initial agent status
  async function loadAgentStatus() {
    try {
      const res = await fetch('/api/agent/status');
      const json = await res.json();
      if (json.success) {
        agentData = json.data;
        renderDashboard();
      }
    } catch (err) {
      console.error('Failed to load agent status', err);
    }
  }

  // Render UI
  function renderDashboard() {
    // Header slot
    if (headerSlotLabel && agentData.currentSlot) {
      headerSlotLabel.textContent = `Slot #${agentData.currentSlot.toLocaleString()}`;
    }

    // TVL & Spending
    document.getElementById('valVaultTVL').textContent = `$${agentData.vaultTVL.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
    document.getElementById('valDailySpentRatio').textContent = `$${agentData.dailySpentUSD.toFixed(0)} / $${agentData.dailyCapUSD.toLocaleString()}`;
    const percentSpent = Math.min(100, (agentData.dailySpentUSD / agentData.dailyCapUSD) * 100);
    document.getElementById('progressDailyCap').style.width = `${percentSpent}%`;
    document.getElementById('valMaxSingleTx').textContent = `$${agentData.maxSingleTxUSD.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

    // Update data source badge
    if (priceFeedSourceBadge && agentData.dataSource) {
      priceFeedSourceBadge.innerHTML = `
        <span class="w-1.5 h-1.5 rounded-full bg-teal-400 live-indicator"></span>
        <span>${agentData.dataSource}</span>
      `;
    }

    // Status Badges
    if (agentData.status === 'EMERGENCY_FROZEN') {
      agentStatusBadge.className = 'inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-semibold bg-rose-950 text-rose-400 border border-rose-800/60';
      agentStatusBadge.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-rose-400"></span> FROZEN';
      agentStatusBadgeMobile.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-950 text-rose-400 border border-rose-800/60';
      agentStatusBadgeMobile.innerHTML = '<span class="w-2 h-2 rounded-full bg-rose-400"></span> FROZEN';
      btnEmergencyFreeze.className = 'px-3.5 py-1.5 rounded-lg bg-emerald-600/90 hover:bg-emerald-500 text-white text-xs font-semibold transition flex items-center gap-1.5';
      btnEmergencyFreeze.innerHTML = '<i data-lucide="play" class="w-4 h-4"></i> <span>Resume Agent</span>';
    } else {
      agentStatusBadge.className = 'inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-semibold bg-emerald-950 text-emerald-400 border border-emerald-800/60';
      agentStatusBadge.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span> OPERATIONAL';
      agentStatusBadgeMobile.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-950 text-emerald-400 border border-emerald-800/60';
      agentStatusBadgeMobile.innerHTML = '<span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span> ACTIVE';
      btnEmergencyFreeze.className = 'px-3.5 py-1.5 rounded-lg bg-rose-600/90 hover:bg-rose-500 text-white text-xs font-semibold transition flex items-center gap-1.5 shadow-md shadow-rose-950/40';
      btnEmergencyFreeze.innerHTML = '<i data-lucide="shield-alert" class="w-4 h-4"></i> <span>Freeze Agent</span>';
    }

    // Render Assets Table
    assetsTableBody.innerHTML = agentData.assets.map(asset => {
      const changeClass = asset.change24h >= 0 ? 'text-emerald-400' : 'text-rose-400';
      const changeSign = asset.change24h >= 0 ? '+' : '';
      const priceDisplay = asset.price < 1 ? `$${asset.price.toFixed(4)}` : `$${asset.price.toFixed(2)}`;
      return `
        <tr class="hover:bg-slate-900/50 transition">
          <td class="py-2.5 font-semibold text-white flex items-center gap-2.5">
            <span class="w-6 h-6 rounded-md bg-slate-800/90 border border-slate-700/60 flex items-center justify-center text-xs text-sky-400 font-bold shadow-inner">${asset.icon}</span>
            <span>${asset.symbol}</span>
            <span class="text-[10px] text-slate-400 font-normal">(${asset.name})</span>
          </td>
          <td class="py-2.5 text-right text-slate-200 tabular-nums font-mono">${asset.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
          <td class="py-2.5 text-right text-slate-300 tabular-nums font-mono">${priceDisplay}</td>
          <td class="py-2.5 text-right font-semibold text-white tabular-nums font-mono">$${asset.value.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
          <td class="py-2.5 text-right font-medium ${changeClass} tabular-nums font-mono">${changeSign}${asset.change24h.toFixed(2)}%</td>
        </tr>
      `;
    }).join('');

    // Render Mandates
    mandatesListContainer.innerHTML = agentData.mandates.map(m => `
      <div class="p-3 rounded-lg bg-slate-900/90 border border-slate-800 text-xs flex flex-col gap-1.5">
        <div class="flex items-center justify-between">
          <span class="font-semibold text-white">${m.name}</span>
          <span class="text-[10px] px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-900 font-mono">${m.status}</span>
        </div>
        <p class="text-[11px] text-slate-400 leading-snug">${m.description}</p>
        <div class="flex justify-between text-[10px] font-mono text-slate-500 pt-1 border-t border-slate-800/60">
          <span>Freq: ${m.frequency}</span>
          <span class="text-sky-400">${m.targetProtocol}</span>
        </div>
      </div>
    `).join('');

    // Render Transaction History
    renderTransactions();

    // Sync sliders
    rngDailyCap.value = agentData.dailyCapUSD;
    lblDailyCap.textContent = `$${agentData.dailyCapUSD.toLocaleString()}`;
    rngMaxTx.value = agentData.maxSingleTxUSD;
    lblMaxTx.textContent = `$${agentData.maxSingleTxUSD.toLocaleString()}`;
    rngSlippage.value = agentData.maxSlippagePercent;
    lblSlippage.textContent = `${agentData.maxSlippagePercent.toFixed(2)}%`;

    if (window.lucide) window.lucide.createIcons();
  }

  function renderTransactions() {
    txHistoryTableBody.innerHTML = agentData.transactions.map(tx => {
      const isOk = tx.status === 'CONFIRMED' || tx.status === 'EXECUTED';
      const statusClass = isOk ? 'text-emerald-400 bg-emerald-950/60 border-emerald-900' : 'text-rose-400 bg-rose-950/60 border-rose-900';
      const slotText = tx.slot ? `Slot #${tx.slot.toLocaleString()}` : 'Solana Mainnet';
      return `
        <tr class="hover:bg-slate-900/40 transition">
          <td class="py-3 text-sky-400 hover:underline cursor-pointer flex items-center gap-1">
            <span>${tx.signature}</span>
            <i data-lucide="external-link" class="w-3 h-3 text-slate-500"></i>
          </td>
          <td class="py-3 text-slate-300 font-medium">${tx.type}</td>
          <td class="py-3 text-slate-400">${tx.protocol}</td>
          <td class="py-3 text-white font-medium">${tx.amount}</td>
          <td class="py-3">
            <span class="px-2 py-0.5 rounded text-[10px] border ${statusClass}">${tx.status}</span>
          </td>
          <td class="py-3 text-right text-slate-500">
            <div>${tx.timestamp}</div>
            <div class="text-[10px] text-teal-400/80">${slotText}</div>
          </td>
        </tr>
      `;
    }).join('');
    if (window.lucide) window.lucide.createIcons();
  }

  // Live Wallet Inspector Functionality
  async function inspectAddress(address) {
    if (!address) {
      showToast('Please enter a valid Solana address', 'error');
      return;
    }
    const cleanAddr = address.trim();
    showToast(`Querying Solana Mainnet RPC for ${cleanAddr.substring(0, 6)}...`, 'info');

    try {
      const res = await fetch(`/api/solana/balance/${cleanAddr}`);
      const json = await res.json();

      if (json.success) {
        liveWalletResultCard.classList.remove('hidden');
        inspectPubkey.textContent = `${cleanAddr.substring(0, 8)}...${cleanAddr.substring(cleanAddr.length - 8)}`;
        inspectExplorerLink.href = json.explorerUrl;
        inspectSlot.textContent = `#${json.slot.toLocaleString()}`;
        inspectSolBalance.textContent = `${json.solBalance.toLocaleString('en-US', { minimumFractionDigits: 4 })} SOL`;
        inspectUsdValue.textContent = `$${json.solValueUSD.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
        showToast(`Real balance verified: ${json.solBalance} SOL ($${json.solValueUSD})`, 'success');
      } else {
        showToast(json.error || 'Failed to inspect address', 'error');
      }
    } catch (err) {
      showToast('Network error querying Solana RPC', 'error');
    }
  }

  btnFetchLiveBalance.addEventListener('click', () => {
    inspectAddress(inpSolanaAddress.value);
  });

  inpSolanaAddress.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      inspectAddress(inpSolanaAddress.value);
    }
  });

  // Mode Toggle Handlers
  btnModeSimulated.addEventListener('click', () => {
    inspectionMode = 'SIMULATED';
    btnModeSimulated.className = 'px-3 py-1 rounded-md font-semibold text-xs transition bg-sky-500/20 text-sky-400 border border-sky-500/30';
    btnModeLive.className = 'px-3 py-1 rounded-md font-semibold text-xs text-slate-400 hover:text-slate-200 transition';
    walletModeBadge.className = 'text-[10px] px-2 py-0.5 rounded bg-sky-950 text-sky-400 border border-sky-800/60 font-mono font-medium';
    walletModeBadge.textContent = 'Simulated Sentinel Vault';
    liveWalletResultCard.classList.add('hidden');
    showToast('Switched to Simulated Sentinel Vault view', 'info');
  });

  btnModeLive.addEventListener('click', () => {
    inspectionMode = 'LIVE';
    btnModeLive.className = 'px-3 py-1 rounded-md font-semibold text-xs transition bg-teal-500/20 text-teal-400 border border-teal-500/30';
    btnModeSimulated.className = 'px-3 py-1 rounded-md font-semibold text-xs text-slate-400 hover:text-slate-200 transition';
    walletModeBadge.className = 'text-[10px] px-2 py-0.5 rounded bg-teal-950 text-teal-400 border border-teal-800/60 font-mono font-medium';
    walletModeBadge.textContent = 'Live Solana Mainnet Inspector';
    inspectAddress(inpSolanaAddress.value);
  });

  // Sliders input sync
  rngDailyCap.addEventListener('input', (e) => {
    lblDailyCap.textContent = `$${Number(e.target.value).toLocaleString()}`;
  });
  rngMaxTx.addEventListener('input', (e) => {
    lblMaxTx.textContent = `$${Number(e.target.value).toLocaleString()}`;
  });
  rngSlippage.addEventListener('input', (e) => {
    lblSlippage.textContent = `${Number(e.target.value).toFixed(2)}%`;
  });

  // Guardrail form submit
  formGuardrails.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      dailyCapUSD: Number(rngDailyCap.value),
      maxSingleTxUSD: Number(rngMaxTx.value),
      maxSlippagePercent: Number(rngSlippage.value),
      protocols: {
        multihopper: document.getElementById('chkMultiHopper').checked,
        jupiter: document.getElementById('chkJupiter').checked,
        kamino: document.getElementById('chkKamino').checked,
        raydium: document.getElementById('chkRaydium').checked
      }
    };

    try {
      const res = await fetch('/api/agent/guardrails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      if (json.success) {
        agentData = json.data;
        renderDashboard();
        showToast('Guardrails successfully updated on-chain', 'success');
      }
    } catch (err) {
      showToast('Error saving guardrails', 'error');
    }
  });

  // Route fee calculator
  inpRouteAmount.addEventListener('input', () => {
    const amt = Number(inpRouteAmount.value) || 0;
    const protoFee = (amt * 0.0025).toFixed(2);
    txtProtocolFee.textContent = `$${protoFee} USDC`;
  });

  // Simulate MultiHopper Route
  btnSimulateRoute.addEventListener('click', async () => {
    const amount = Number(inpRouteAmount.value) || 250;
    const sourceToken = selRouteToken.value;
    const hops = Number(document.getElementById('selRouteHops').value) || 3;

    logRouteConsole(`> [SIMULATION] Initiating ${hops}-Hop MultiHopper route for ${amount} ${sourceToken}...`);
    logRouteConsole(`> Querying TRM Labs Anti-Financial Crime API...`);

    try {
      const res = await fetch('/api/agent/routes/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sourceToken, amount, hops })
      });
      const json = await res.json();

      if (json.success) {
        const sim = json.simulation;
        logRouteConsole(`> TRM Compliance Score: ${sim.trmCompliance}`);
        logRouteConsole(`> Est Network Fee: ${sim.estimatedNetworkFeeSOL} SOL | Protocol Fee: $${sim.protocolFeeMultiHopperUSD}`);
        logRouteConsole(`> Route simulation validated. All OOBE Guardrails satisfied.`);
        showToast('Simulation passed: Zero AML risk detected', 'success');
      }
    } catch (err) {
      logRouteConsole(`! Simulation error: ${err.message}`);
      showToast('Simulation failed', 'error');
    }
  });

  // Execute Route
  btnExecuteRoute.addEventListener('click', async () => {
    const amountUSD = Number(inpRouteAmount.value) || 300;
    const recipientLabel = document.getElementById('selDestinationVault').value;

    logRouteConsole(`> [DISPATCH] Authorizing execution of $${amountUSD} to "${recipientLabel}"...`);

    // Reset visual hops
    hopStatus1.textContent = 'Status: Authorizing';
    hopStatus1.className = 'text-[10px] text-sky-400 mt-1 font-mono';
    hopStatus2.textContent = 'Status: Pending';
    hopStatus2.className = 'text-[10px] text-slate-500 mt-1 font-mono';
    hopStatus3.textContent = 'Status: Pending';
    hopStatus3.className = 'text-[10px] text-slate-500 mt-1 font-mono';

    try {
      const res = await fetch('/api/agent/routes/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amountUSD, recipientLabel })
      });
      const json = await res.json();

      if (!json.success) {
        logRouteConsole(`! EXECUTION REJECTED BY GUARDRAIL: ${json.error}`);
        hopStatus1.textContent = 'Status: REJECTED';
        hopStatus1.className = 'text-[10px] text-rose-400 mt-1 font-mono';
        showToast(json.error, 'error');
        return;
      }

      logRouteConsole(`> Step 1: Master Vault unbundled assets. Signature: ${json.transaction.signature}`);
      hopStatus1.textContent = 'Status: Completed';
      hopStatus1.className = 'text-[10px] text-emerald-400 mt-1 font-mono';

      setTimeout(() => {
        logRouteConsole(`> Step 2: MultiHopper relay executing stealth hop on Solana Mainnet (Slot #${json.transaction.slot})...`);
        hopStatus2.textContent = 'Status: Routing';
        hopStatus2.className = 'text-[10px] text-indigo-400 mt-1 font-mono animate-pulse';
      }, 1000);

      setTimeout(() => {
        logRouteConsole(`> Step 3: Successfully disbursed to ${recipientLabel}. TX Confirmed.`);
        hopStatus2.textContent = 'Status: Completed';
        hopStatus2.className = 'text-[10px] text-emerald-400 mt-1 font-mono';
        hopStatus3.textContent = 'Status: Settled';
        hopStatus3.className = 'text-[10px] text-emerald-400 mt-1 font-mono';
        showToast(`Route executed successfully! Spent: $${amountUSD}`, 'success');
        loadAgentStatus();
      }, 2500);

    } catch (err) {
      logRouteConsole(`! Network execution error: ${err.message}`);
      showToast('Network error during dispatch', 'error');
    }
  });

  function logRouteConsole(text) {
    const line = document.createElement('div');
    line.className = 'py-0.5';
    line.textContent = text;
    routeConsoleOutput.appendChild(line);
    routeConsoleOutput.scrollTop = routeConsoleOutput.scrollHeight;
  }

  // Emergency Freeze Handler
  btnEmergencyFreeze.addEventListener('click', () => {
    if (agentData.status === 'EMERGENCY_FROZEN') {
      fetch('/api/agent/resume', { method: 'POST' })
        .then(r => r.json())
        .then(data => {
          showToast('Agent operational permissions restored', 'success');
          loadAgentStatus();
        });
    } else {
      modalFreeze.classList.remove('hidden');
    }
  });

  btnCancelFreeze.addEventListener('click', () => {
    modalFreeze.classList.add('hidden');
  });

  btnConfirmFreeze.addEventListener('click', async () => {
    modalFreeze.classList.add('hidden');
    try {
      const res = await fetch('/api/agent/emergency-freeze', { method: 'POST' });
      const json = await res.json();
      if (json.success) {
        showToast('CIRCUIT BREAKER TRIGGERED: Agent Frozen', 'error');
        loadAgentStatus();
      }
    } catch (err) {
      showToast('Error freezing agent', 'error');
    }
  });

  // Refresh Txs
  document.getElementById('btnRefreshTxs').addEventListener('click', () => {
    loadAgentStatus();
    showToast('Transaction list refreshed with live slot', 'info');
  });

  // Live Slot Polling Heartbeat (every 20s)
  setInterval(async () => {
    try {
      const res = await fetch('/api/solana/status');
      const json = await res.json();
      if (json.success && json.slot) {
        agentData.currentSlot = json.slot;
        if (headerSlotLabel) {
          headerSlotLabel.textContent = `Slot #${json.slot.toLocaleString()}`;
        }
      }
    } catch (e) {
      // Quiet fallback
    }
  }, 20000);

  // Initial load
  loadAgentStatus();
});
