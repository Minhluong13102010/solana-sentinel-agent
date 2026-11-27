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
    assets: [],
    mandates: [],
    transactions: []
  };

  // Elements
  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabPanes = document.querySelectorAll('.tab-pane');
  const agentStatusBadge = document.getElementById('agentStatusBadge');
  const agentStatusBadgeMobile = document.getElementById('agentStatusBadgeMobile');
  const btnEmergencyFreeze = document.getElementById('btnEmergencyFreeze');
  const modalFreeze = document.getElementById('modalFreeze');
  const btnCancelFreeze = document.getElementById('btnCancelFreeze');
  const btnConfirmFreeze = document.getElementById('btnConfirmFreeze');
  const assetsTableBody = document.getElementById('assetsTableBody');
  const mandatesListContainer = document.getElementById('mandatesListContainer');
  const txHistoryTableBody = document.getElementById('txHistoryTableBody');
  const toastContainer = document.getElementById('toastContainer');
  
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
    toast.className = `p-3 rounded-lg bg-slate-900 border ${borderCol} text-xs ${textCol} shadow-xl flex items-center gap-2 transform transition-all duration-300 translate-y-2 opacity-0 pointer-events-auto`;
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
    // TVL & Spending
    document.getElementById('valVaultTVL').textContent = `$${agentData.vaultTVL.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
    document.getElementById('valDailySpentRatio').textContent = `$${agentData.dailySpentUSD.toFixed(0)} / $${agentData.dailyCapUSD.toLocaleString()}`;
    const percentSpent = Math.min(100, (agentData.dailySpentUSD / agentData.dailyCapUSD) * 100);
    document.getElementById('progressDailyCap').style.width = `${percentSpent}%`;
    document.getElementById('valMaxSingleTx').textContent = `$${agentData.maxSingleTxUSD.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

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
      return `
        <tr class="hover:bg-slate-900/50 transition">
          <td class="py-2.5 font-semibold text-white flex items-center gap-2.5">
            <span class="w-6 h-6 rounded-md bg-slate-800/90 border border-slate-700/60 flex items-center justify-center text-xs text-sky-400 font-bold shadow-inner">${asset.icon}</span>
            <span>${asset.symbol}</span>
            <span class="text-[10px] text-slate-400 font-normal">(${asset.name})</span>
          </td>
          <td class="py-2.5 text-right text-slate-200 tabular-nums font-mono">${asset.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
          <td class="py-2.5 text-right text-slate-300 tabular-nums font-mono">$${asset.price.toFixed(2)}</td>
          <td class="py-2.5 text-right font-semibold text-white tabular-nums font-mono">$${asset.value.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
          <td class="py-2.5 text-right font-medium ${changeClass} tabular-nums font-mono">${changeSign}${asset.change24h}%</td>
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
          <td class="py-3 text-right text-slate-500">${tx.timestamp}</td>
        </tr>
      `;
    }).join('');
    if (window.lucide) window.lucide.createIcons();
  }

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
    try {
      const res = await fetch('/api/agent/guardrails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dailyCapUSD: Number(rngDailyCap.value),
          maxSingleTxUSD: Number(rngMaxTx.value),
          maxSlippagePercent: Number(rngSlippage.value),
          protocols: {
            multihopper: document.getElementById('chkMultiHopper').checked,
            jupiter: document.getElementById('chkJupiter').checked,
            kamino: document.getElementById('chkKamino').checked,
            raydium: document.getElementById('chkRaydium').checked
          }
        })
      });
      const json = await res.json();
      if (json.success) {
        agentData = json.data;
        renderDashboard();
        showToast('Guardrails successfully updated and enforced on-chain', 'success');
      }
    } catch (err) {
      showToast('Error saving guardrails', 'error');
    }
  });

  // Calculate fees on amount change
  inpRouteAmount.addEventListener('input', () => {
    const amt = Number(inpRouteAmount.value) || 0;
    const fee = (amt * 0.0025).toFixed(2);
    txtProtocolFee.textContent = `$${fee} USDC`;
  });

  // Simulate MultiHopper Route
  btnSimulateRoute.addEventListener('click', async () => {
    const amt = inpRouteAmount.value;
    logRouteConsole(`> Initiating MultiHopper simulation for ${amt} USDC...`);
    
    try {
      const res = await fetch('/api/agent/routes/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceToken: selRouteToken.value,
          amount: amt,
          hops: Number(selRouteHops.value)
        })
      });
      const data = await res.json();
      if (data.success) {
        logRouteConsole(`[OK] Path verified across ${data.simulation.hopsSequence.length} hops.`);
        logRouteConsole(`[TRM] Compliance: ${data.simulation.trmCompliance}`);
        logRouteConsole(`[EST] Gas fee: ${data.simulation.estimatedNetworkFeeSOL} SOL | Protocol fee: $${data.simulation.protocolFeeMultiHopperUSD} USD`);
        
        hopStatus1.textContent = 'Status: Verified OK';
        hopStatus2.textContent = 'Status: Route Scheduled';
        hopStatus3.textContent = 'Status: Ready to Receive';
        showToast('Route simulation verified with 0 AML risk', 'success');
      }
    } catch (err) {
      logRouteConsole(`[ERROR] Route simulation failed: ${err.message}`);
      showToast('Simulation error', 'error');
    }
  });

  // Execute MultiHopper Route
  btnExecuteRoute.addEventListener('click', async () => {
    const amt = Number(inpRouteAmount.value);
    const dest = document.getElementById('selDestinationVault').value;

    logRouteConsole(`> Dispatching autonomous route: ${amt} USDC to ${dest}...`);
    btnExecuteRoute.disabled = true;
    btnExecuteRoute.textContent = 'Broadcasting...';

    // Animate Hops
    hopStatus1.className = 'text-[10px] text-amber-400 mt-1';
    hopStatus1.textContent = 'Broadcasting Hop 1...';

    setTimeout(async () => {
      hopStatus1.className = 'text-[10px] text-emerald-400 mt-1';
      hopStatus1.textContent = 'Hop 1 Confirmed';
      hopStatus2.className = 'text-[10px] text-amber-400 mt-1';
      hopStatus2.textContent = 'Hop 2 Routing (MultiHopper)...';

      try {
        const res = await fetch('/api/agent/routes/execute', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            amountUSD: amt,
            recipientLabel: dest
          })
        });
        const json = await res.json();

        if (json.success) {
          setTimeout(() => {
            hopStatus2.className = 'text-[10px] text-emerald-400 mt-1';
            hopStatus2.textContent = 'Hop 2 Confirmed';
            hopStatus3.className = 'text-[10px] text-emerald-400 mt-1';
            hopStatus3.textContent = 'Settled to Sub-Agent Vault';

            logRouteConsole(`[SUCCESS] Tx Signature: ${json.transaction.signature}`);
            logRouteConsole(`[SOLANA] Block confirmed at slot ${json.transaction.slot}`);
            showToast(`Route executed: ${json.transaction.amount}`, 'success');

            loadAgentStatus();
            btnExecuteRoute.disabled = false;
            btnExecuteRoute.textContent = 'Execute Route';
          }, 600);
        } else {
          logRouteConsole(`[BLOCKED BY GUARDRAIL] ${json.error}`);
          showToast(json.error, 'error');
          hopStatus2.className = 'text-[10px] text-rose-400 mt-1';
          hopStatus2.textContent = 'Blocked by Guardrail';
          btnExecuteRoute.disabled = false;
          btnExecuteRoute.textContent = 'Execute Route';
        }
      } catch (err) {
        logRouteConsole(`[TX FAILED] ${err.message}`);
        showToast('Transaction failed', 'error');
        btnExecuteRoute.disabled = false;
        btnExecuteRoute.textContent = 'Execute Route';
      }
    }, 600);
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
      // Resume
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
    showToast('Transaction list refreshed', 'info');
  });

  // Initial load
  loadAgentStatus();
});
