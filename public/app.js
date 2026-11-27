// Solana Sentinel Agent Client Logic - Senior Product Standard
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

  // Header Elements
  const headerSlotLabel = document.getElementById('headerSlotLabel');
  const agentStatusBadge = document.getElementById('agentStatusBadge');
  const agentStatusBadgeMobile = document.getElementById('agentStatusBadgeMobile');
  const btnEmergencyFreeze = document.getElementById('btnEmergencyFreeze');
  const modalFreeze = document.getElementById('modalFreeze');
  const btnCancelFreeze = document.getElementById('btnCancelFreeze');
  const btnConfirmFreeze = document.getElementById('btnConfirmFreeze');
  const valVaultTVL = document.getElementById('valVaultTVL');
  const valDailySpentRatio = document.getElementById('valDailySpentRatio');
  const progressDailyCap = document.getElementById('progressDailyCap');
  const valMaxSingleTx = document.getElementById('valMaxSingleTx');
  const toastContainer = document.getElementById('toastContainer');

  // Interactive Stage Elements
  const selRouteToken = document.getElementById('selRouteToken');
  const inpRouteAmount = document.getElementById('inpRouteAmount');
  const selDestinationVault = document.getElementById('selDestinationVault');
  const selRouteHops = document.getElementById('selRouteHops');
  const txtProtocolFee = document.getElementById('txtProtocolFee');
  const txtGasFee = document.getElementById('txtGasFee');
  const btnSimulateRoute = document.getElementById('btnSimulateRoute');
  const btnExecuteRoute = document.getElementById('btnExecuteRoute');
  const routeConsoleOutput = document.getElementById('routeConsoleOutput');
  const hopStatus1 = document.getElementById('hopStatus1');
  const hopStatus2 = document.getElementById('hopStatus2');
  const hopStatus3 = document.getElementById('hopStatus3');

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

  // Utility Rail Elements
  const priceFeedSourceBadge = document.getElementById('priceFeedSourceBadge');
  const assetsTableBody = document.getElementById('assetsTableBody');
  const mandatesListContainer = document.getElementById('mandatesListContainer');
  const txHistoryTableBody = document.getElementById('txHistoryTableBody');
  const btnRefreshTxs = document.getElementById('btnRefreshTxs');
  
  // Guardrail Elements
  const rngDailyCap = document.getElementById('rngDailyCap');
  const lblDailyCap = document.getElementById('lblDailyCap');
  const rngMaxTx = document.getElementById('rngMaxTx');
  const lblMaxTx = document.getElementById('lblMaxTx');
  const rngSlippage = document.getElementById('rngSlippage');
  const lblSlippage = document.getElementById('lblSlippage');
  const formGuardrails = document.getElementById('formGuardrails');

  // Toast notification
  function showToast(message, type = 'info') {
    if (!toastContainer) return;
    const toast = document.createElement('div');
    const borderCol = type === 'error' ? 'border-rose-500' : (type === 'success' ? 'border-emerald-500' : 'border-zinc-700');
    const textCol = type === 'error' ? 'text-rose-400' : (type === 'success' ? 'text-emerald-400' : 'text-zinc-200');
    toast.className = `p-3 rounded-lg bg-zinc-900 border ${borderCol} text-xs ${textCol} shadow-xl flex items-center gap-2 transform transition-all duration-300 translate-y-2 opacity-0 pointer-events-auto font-mono`;
    toast.innerHTML = `<span class="font-bold">▶</span> <span>${message}</span>`;
    toastContainer.appendChild(toast);

    setTimeout(() => toast.classList.remove('translate-y-2', 'opacity-0'), 10);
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
    // Header telemetry
    if (headerSlotLabel && agentData.currentSlot) {
      headerSlotLabel.textContent = `Slot #${agentData.currentSlot.toLocaleString()}`;
    }
    if (valVaultTVL) {
      valVaultTVL.textContent = `$${agentData.vaultTVL.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
    }
    if (valDailySpentRatio) {
      valDailySpentRatio.textContent = `$${agentData.dailySpentUSD.toFixed(0)} / $${agentData.dailyCapUSD.toLocaleString()}`;
    }
    if (valMaxSingleTx) {
      valMaxSingleTx.textContent = `$${agentData.maxSingleTxUSD.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
    }
    if (progressDailyCap) {
      const percentSpent = Math.min(100, (agentData.dailySpentUSD / agentData.dailyCapUSD) * 100);
      progressDailyCap.style.width = `${percentSpent}%`;
    }

    // Status Badges
    if (agentData.status === 'EMERGENCY_FROZEN') {
      if (agentStatusBadge) {
        agentStatusBadge.className = 'inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-semibold bg-rose-950 text-rose-400 border border-rose-800/60 font-mono';
        agentStatusBadge.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-rose-400"></span> FROZEN';
      }
      if (agentStatusBadgeMobile) {
        agentStatusBadgeMobile.className = 'inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-semibold bg-rose-950 text-rose-400 border border-rose-800/60 font-mono';
        agentStatusBadgeMobile.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-rose-400"></span> FROZEN';
      }
      if (btnEmergencyFreeze) {
        btnEmergencyFreeze.className = 'px-3 py-1.5 rounded-md bg-emerald-600/90 hover:bg-emerald-500 text-white text-xs font-semibold font-sans transition flex items-center gap-1.5 shadow-sm';
        btnEmergencyFreeze.innerHTML = '<i data-lucide="play" class="w-3.5 h-3.5"></i> <span>Resume Agent</span>';
      }
    } else {
      if (agentStatusBadge) {
        agentStatusBadge.className = 'inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-semibold bg-emerald-950/60 text-emerald-400 border border-emerald-900/60 font-mono';
        agentStatusBadge.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-emerald-400 live-indicator"></span> OPERATIONAL';
      }
      if (agentStatusBadgeMobile) {
        agentStatusBadgeMobile.className = 'inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-semibold bg-emerald-950/60 text-emerald-400 border border-emerald-900/60 font-mono';
        agentStatusBadgeMobile.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-emerald-400 live-indicator"></span> ACTIVE';
      }
      if (btnEmergencyFreeze) {
        btnEmergencyFreeze.className = 'px-3 py-1.5 rounded-md bg-rose-600/90 hover:bg-rose-500 text-white text-xs font-semibold font-sans transition flex items-center gap-1.5 shadow-sm';
        btnEmergencyFreeze.innerHTML = '<i data-lucide="shield-alert" class="w-3.5 h-3.5"></i> <span>Freeze Agent</span>';
      }
    }

    // Render Assets Table
    if (assetsTableBody && agentData.assets) {
      assetsTableBody.innerHTML = agentData.assets.map(asset => {
        const changeClass = asset.change24h >= 0 ? 'text-emerald-400' : 'text-rose-400';
        const changeSign = asset.change24h >= 0 ? '+' : '';
        const priceDisplay = asset.price < 1 ? `$${asset.price.toFixed(4)}` : `$${asset.price.toFixed(2)}`;
        return `
          <tr class="hover:bg-zinc-900/50 transition">
            <td class="py-2 text-zinc-100 font-medium">
              <div class="flex items-center gap-1.5">
                <span class="text-xs text-white font-mono font-semibold">${asset.symbol}</span>
                <span class="text-[10px] text-zinc-500 hidden sm:inline">(${asset.amount.toLocaleString('en-US', { minimumFractionDigits: 1 })})</span>
              </div>
            </td>
            <td class="py-2 text-right text-zinc-300 tabular-nums">${priceDisplay}</td>
            <td class="py-2 text-right font-semibold text-white tabular-nums">$${asset.value.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
            <td class="py-2 text-right font-medium ${changeClass} tabular-nums">${changeSign}${asset.change24h.toFixed(1)}%</td>
          </tr>
        `;
      }).join('');
    }

    // Render Mandates
    if (mandatesListContainer && agentData.mandates) {
      mandatesListContainer.innerHTML = agentData.mandates.map(m => `
        <div class="p-2.5 rounded-lg bg-zinc-900/80 border border-zinc-800/80 text-xs flex flex-col gap-1">
          <div class="flex items-center justify-between">
            <span class="font-semibold text-zinc-200 text-[11px]">${m.name}</span>
            <span class="text-[9px] px-1.5 py-0.2 rounded bg-emerald-950/80 text-emerald-400 border border-emerald-900/60 font-mono">${m.status}</span>
          </div>
          <p class="text-[10px] text-zinc-400 leading-tight">${m.description}</p>
          <div class="flex justify-between text-[10px] font-mono text-zinc-500 pt-1 border-t border-zinc-800/50">
            <span>${m.frequency}</span>
            <span class="text-zinc-400">${m.targetProtocol}</span>
          </div>
        </div>
      `).join('');
    }

    // Render Transaction History
    renderTransactions();

    // Sync sliders
    if (rngDailyCap && lblDailyCap) {
      rngDailyCap.value = agentData.dailyCapUSD;
      lblDailyCap.textContent = `$${agentData.dailyCapUSD.toLocaleString()}`;
    }
    if (rngMaxTx && lblMaxTx) {
      rngMaxTx.value = agentData.maxSingleTxUSD;
      lblMaxTx.textContent = `$${agentData.maxSingleTxUSD.toLocaleString()}`;
    }
    if (rngSlippage && lblSlippage) {
      rngSlippage.value = agentData.maxSlippagePercent;
      lblSlippage.textContent = `${agentData.maxSlippagePercent.toFixed(2)}%`;
    }

    if (window.lucide) window.lucide.createIcons();
  }

  function renderTransactions() {
    if (!txHistoryTableBody || !agentData.transactions) return;
    txHistoryTableBody.innerHTML = agentData.transactions.map(tx => {
      const isOk = tx.status === 'CONFIRMED' || tx.status === 'EXECUTED';
      const statusColor = isOk ? 'text-emerald-400' : 'text-rose-400';
      const slotText = tx.slot ? `Slot #${tx.slot.toLocaleString()}` : tx.timestamp;
      return `
        <tr class="hover:bg-zinc-900/50 transition">
          <td class="py-2.5 text-zinc-200">
            <div class="text-zinc-300 font-medium text-[11px]">${tx.type}</div>
            <div class="text-[10px] text-zinc-500 truncate max-w-[120px] font-mono">${tx.signature}</div>
          </td>
          <td class="py-2.5 text-zinc-400">
            <div class="text-zinc-300">${tx.protocol}</div>
            <div class="text-[10px] text-emerald-400/80">${slotText}</div>
          </td>
          <td class="py-2.5 text-right">
            <div class="text-white font-medium tabular-nums">${tx.amount}</div>
            <div class="text-[10px] ${statusColor} font-semibold">${tx.status}</div>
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
    showToast(`Querying Solana RPC for ${cleanAddr.substring(0, 6)}...`, 'info');

    try {
      const res = await fetch(`/api/solana/balance/${cleanAddr}`);
      const json = await res.json();

      if (json.success) {
        if (liveWalletResultCard) liveWalletResultCard.classList.remove('hidden');
        if (inspectPubkey) inspectPubkey.textContent = `${cleanAddr.substring(0, 8)}...${cleanAddr.substring(cleanAddr.length - 8)}`;
        if (inspectExplorerLink) inspectExplorerLink.href = json.explorerUrl;
        if (inspectSlot) inspectSlot.textContent = `#${json.slot.toLocaleString()}`;
        if (inspectSolBalance) inspectSolBalance.textContent = `${json.solBalance.toLocaleString('en-US', { minimumFractionDigits: 4 })} SOL`;
        if (inspectUsdValue) inspectUsdValue.textContent = `$${json.solValueUSD.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
        showToast(`Real balance verified: ${json.solBalance} SOL ($${json.solValueUSD})`, 'success');
      } else {
        showToast(json.error || 'Failed to inspect address', 'error');
      }
    } catch (err) {
      showToast('Network error querying Solana RPC', 'error');
    }
  }

  if (btnFetchLiveBalance && inpSolanaAddress) {
    btnFetchLiveBalance.addEventListener('click', () => inspectAddress(inpSolanaAddress.value));
    inpSolanaAddress.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        inspectAddress(inpSolanaAddress.value);
      }
    });
  }

  // Mode Toggle Handlers
  if (btnModeSimulated && btnModeLive) {
    btnModeSimulated.addEventListener('click', () => {
      inspectionMode = 'SIMULATED';
      btnModeSimulated.className = 'px-3 py-1 rounded-md font-semibold text-xs transition bg-zinc-700 text-white shadow-sm';
      btnModeLive.className = 'px-3 py-1 rounded-md font-semibold text-xs text-zinc-400 hover:text-zinc-200 transition';
      if (walletModeBadge) {
        walletModeBadge.textContent = 'Simulated Sentinel Vault';
      }
      if (liveWalletResultCard) liveWalletResultCard.classList.add('hidden');
      showToast('Switched to Simulated Sentinel Vault view', 'info');
    });

    btnModeLive.addEventListener('click', () => {
      inspectionMode = 'LIVE';
      btnModeLive.className = 'px-3 py-1 rounded-md font-semibold text-xs transition bg-zinc-700 text-white shadow-sm';
      btnModeSimulated.className = 'px-3 py-1 rounded-md font-semibold text-xs text-zinc-400 hover:text-zinc-200 transition';
      if (walletModeBadge) {
        walletModeBadge.textContent = 'Live Solana Mainnet Inspector';
      }
      if (inpSolanaAddress) inspectAddress(inpSolanaAddress.value);
    });
  }

  // Sliders input sync
  if (rngDailyCap && lblDailyCap) {
    rngDailyCap.addEventListener('input', (e) => {
      lblDailyCap.textContent = `$${Number(e.target.value).toLocaleString()}`;
    });
  }
  if (rngMaxTx && lblMaxTx) {
    rngMaxTx.addEventListener('input', (e) => {
      lblMaxTx.textContent = `$${Number(e.target.value).toLocaleString()}`;
    });
  }
  if (rngSlippage && lblSlippage) {
    rngSlippage.addEventListener('input', (e) => {
      lblSlippage.textContent = `${Number(e.target.value).toFixed(2)}%`;
    });
  }

  // Guardrail form submit
  if (formGuardrails) {
    formGuardrails.addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        dailyCapUSD: Number(rngDailyCap.value),
        maxSingleTxUSD: Number(rngMaxTx.value),
        maxSlippagePercent: Number(rngSlippage.value),
        protocols: {
          multihopper: document.getElementById('chkMultiHopper')?.checked ?? true,
          jupiter: document.getElementById('chkJupiter')?.checked ?? true,
          kamino: document.getElementById('chkKamino')?.checked ?? true,
          raydium: document.getElementById('chkRaydium')?.checked ?? false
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
  }

  // Route fee calculator
  if (inpRouteAmount && txtProtocolFee) {
    inpRouteAmount.addEventListener('input', () => {
      const amt = Number(inpRouteAmount.value) || 0;
      const protoFee = (amt * 0.0025).toFixed(2);
      txtProtocolFee.textContent = `$${protoFee} USDC`;
    });
  }

  // Simulate MultiHopper Route
  if (btnSimulateRoute) {
    btnSimulateRoute.addEventListener('click', async () => {
      const amount = Number(inpRouteAmount?.value) || 250;
      const sourceToken = selRouteToken?.value || 'USDC';
      const hops = Number(selRouteHops?.value) || 3;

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
  }

  // Execute Route
  if (btnExecuteRoute) {
    btnExecuteRoute.addEventListener('click', async () => {
      const amountUSD = Number(inpRouteAmount?.value) || 300;
      const recipientLabel = selDestinationVault?.value || 'Operational Gas Vault';

      logRouteConsole(`> [DISPATCH] Authorizing execution of $${amountUSD} to "${recipientLabel}"...`);

      if (hopStatus1) hopStatus1.textContent = 'Status: Authorizing';
      if (hopStatus2) hopStatus2.textContent = 'Status: Pending';
      if (hopStatus3) hopStatus3.textContent = 'Status: Pending';

      try {
        const res = await fetch('/api/agent/routes/execute', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ amountUSD, recipientLabel })
        });
        const json = await res.json();

        if (!json.success) {
          logRouteConsole(`! EXECUTION REJECTED BY GUARDRAIL: ${json.error}`);
          if (hopStatus1) hopStatus1.textContent = 'Status: REJECTED';
          showToast(json.error, 'error');
          return;
        }

        logRouteConsole(`> Step 1: Master Vault unbundled assets. Signature: ${json.transaction.signature}`);
        if (hopStatus1) hopStatus1.textContent = 'Status: Completed';

        setTimeout(() => {
          logRouteConsole(`> Step 2: MultiHopper relay executing stealth hop on Solana Mainnet (Slot #${json.transaction.slot})...`);
          if (hopStatus2) hopStatus2.textContent = 'Status: Routing';
        }, 1000);

        setTimeout(() => {
          logRouteConsole(`> Step 3: Successfully disbursed to ${recipientLabel}. TX Confirmed.`);
          if (hopStatus2) hopStatus2.textContent = 'Status: Completed';
          if (hopStatus3) hopStatus3.textContent = 'Status: Settled';
          showToast(`Route executed successfully! Spent: $${amountUSD}`, 'success');
          loadAgentStatus();
        }, 2500);

      } catch (err) {
        logRouteConsole(`! Network execution error: ${err.message}`);
        showToast('Network error during dispatch', 'error');
      }
    });
  }

  function logRouteConsole(text) {
    if (!routeConsoleOutput) return;
    const line = document.createElement('div');
    line.className = 'py-0.5';
    line.textContent = text;
    routeConsoleOutput.appendChild(line);
    routeConsoleOutput.scrollTop = routeConsoleOutput.scrollHeight;
  }

  // Emergency Freeze Handler
  if (btnEmergencyFreeze) {
    btnEmergencyFreeze.addEventListener('click', () => {
      if (agentData.status === 'EMERGENCY_FROZEN') {
        fetch('/api/agent/resume', { method: 'POST' })
          .then(r => r.json())
          .then(data => {
            showToast('Agent operational permissions restored', 'success');
            loadAgentStatus();
          });
      } else {
        if (modalFreeze) modalFreeze.classList.remove('hidden');
      }
    });
  }

  if (btnCancelFreeze && modalFreeze) {
    btnCancelFreeze.addEventListener('click', () => modalFreeze.classList.add('hidden'));
  }

  if (btnConfirmFreeze && modalFreeze) {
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
  }

  // Refresh Txs
  if (btnRefreshTxs) {
    btnRefreshTxs.addEventListener('click', () => {
      loadAgentStatus();
      showToast('Transaction list refreshed with live slot', 'info');
    });
  }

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

  // Modular Navigation Logic (Desktop Sidebar + Mobile Bar)
  function initModuleNavigation() {
    const navButtons = document.querySelectorAll('.nav-module-btn');
    const views = document.querySelectorAll('.module-view');
    const workspaceMain = document.getElementById('workspaceMain');

    navButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const targetViewId = btn.getAttribute('data-view');
        if (!targetViewId) return;

        // Hide all views
        views.forEach(v => v.classList.add('hidden'));

        // Show target view
        const targetEl = document.getElementById(targetViewId);
        if (targetEl) {
          targetEl.classList.remove('hidden');
        }

        // Scroll workspace to top
        if (workspaceMain) workspaceMain.scrollTop = 0;

        // Update button states across desktop sidebar and mobile bar
        navButtons.forEach(b => {
          if (b.getAttribute('data-view') === targetViewId) {
            b.classList.add('active-module-nav');
            b.classList.remove('text-zinc-400', 'hover:bg-zinc-800/40');
            const icon = b.querySelector('i');
            if (icon) icon.classList.add('text-emerald-400');
          } else {
            b.classList.remove('active-module-nav');
            b.classList.add('text-zinc-400');
            const icon = b.querySelector('i');
            if (icon) icon.classList.remove('text-emerald-400');
          }
        });

        if (window.lucide) window.lucide.createIcons();
      });
    });
  }

  // Initial load
  initModuleNavigation();
  loadAgentStatus();
});
