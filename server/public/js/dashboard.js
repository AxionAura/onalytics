(function () {
  let currentSite = null;
  let currentRange = '7d';

  const siteSelect = document.getElementById('siteSelect');
  const rangeButtons = document.querySelectorAll('.range-btn');

  // Range button clicks
  rangeButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      rangeButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentRange = btn.dataset.range;
      loadData();
    });
  });

  // Site select
  siteSelect.addEventListener('change', () => {
    currentSite = siteSelect.value;
    loadData();
  });

  // Load sites list
  async function loadSites() {
    try {
      const res = await fetch('/api/sites');
      const sites = await res.json();
      siteSelect.innerHTML = sites.map(s => `<option value="${s.id}">${s.name}</option>`).join('');
      if (sites.length > 0) {
        currentSite = sites[0].id;
        loadData();
      }
    } catch (e) {
      console.error('Failed to load sites:', e);
    }
  }

  // Load dashboard data
  async function loadData() {
    if (!currentSite) return;
    try {
      const res = await fetch(`/api/dashboard?site_id=${encodeURIComponent(currentSite)}&range=${currentRange}`);
      const data = await res.json();
      renderStats(data);
      renderChart(data.viewsOverTime);
      renderTable('topPagesTable', data.topPages);
      renderTable('topReferrersTable', data.topReferrers);
      renderTable('deviceTable', data.byDevice);
      renderTable('browserTable', data.byBrowser);
      renderTable('osTable', data.byOS);
    } catch (e) {
      console.error('Failed to load data:', e);
    }
  }

  function renderStats(data) {
    document.getElementById('totalViews').textContent = data.totalViews.toLocaleString();
    document.getElementById('uniqueVisitors').textContent = data.uniqueVisitors.toLocaleString();
  }

  function renderTable(tableId, rows) {
    const table = document.getElementById(tableId);
    const tbody = table.querySelector('tbody');
    if (!rows || rows.length === 0) {
      tbody.innerHTML = '<tr><td style="color:var(--text-muted)">No data yet</td><td></td></tr>';
      return;
    }
    const maxViews = rows[0].views;
    tbody.innerHTML = rows.map(r => {
      const pct = Math.round((r.views / maxViews) * 100);
      return `<tr>
        <td>${r.path || r.referrer || r.device || r.browser || r.os}</td>
        <td>${r.views}</td>
      </tr>`;
    }).join('');
  }

  // Draw simple bar chart on canvas
  function renderChart(timeData) {
    const canvas = document.getElementById('viewsChart');
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;

    canvas.width = canvas.offsetWidth * dpr;
    canvas.height = 200 * dpr;
    ctx.scale(dpr, dpr);

    const W = canvas.offsetWidth;
    const H = 200;
    const pad = { top: 10, right: 10, bottom: 30, left: 40 };

    ctx.clearRect(0, 0, W, H);

    if (!timeData || timeData.length === 0) {
      ctx.fillStyle = '#8b949e';
      ctx.font = '13px sans-serif';
      ctx.fillText('No data yet', W / 2 - 40, H / 2);
      return;
    }

    const maxX = timeData.length - 1;
    const maxY = Math.max(...timeData.map(d => d.views), 1);

    const chartW = W - pad.left - pad.right;
    const chartH = H - pad.top - pad.bottom;

    function x(i) { return pad.left + (i / maxX) * chartW; }
    function y(v) { return pad.top + chartH - (v / maxY) * chartH; }

    // Grid lines
    ctx.strokeStyle = '#21262d';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const yy = pad.top + (i / 4) * chartH;
      ctx.beginPath();
      ctx.moveTo(pad.left, yy);
      ctx.lineTo(W - pad.right, yy);
      ctx.stroke();
      ctx.fillStyle = '#8b949e';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(Math.round(maxY * (1 - i / 4)), pad.left - 6, yy + 4);
    }

    // Line + area
    const gradient = ctx.createLinearGradient(0, pad.top, 0, pad.top + chartH);
    gradient.addColorStop(0, 'rgba(88, 166, 255, 0.3)');
    gradient.addColorStop(1, 'rgba(88, 166, 255, 0)');

    ctx.beginPath();
    ctx.moveTo(x(0), y(timeData[0].views));
    for (let i = 1; i < timeData.length; i++) {
      ctx.lineTo(x(i), y(timeData[i].views));
    }
    ctx.lineTo(x(timeData.length - 1), pad.top + chartH);
    ctx.lineTo(x(0), pad.top + chartH);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();

    // Line
    ctx.beginPath();
    ctx.moveTo(x(0), y(timeData[0].views));
    for (let i = 1; i < timeData.length; i++) {
      ctx.lineTo(x(i), y(timeData[i].views));
    }
    ctx.strokeStyle = '#58a6ff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Dots
    timeData.forEach((d, i) => {
      ctx.beginPath();
      ctx.arc(x(i), y(d.views), 3, 0, Math.PI * 2);
      ctx.fillStyle = '#58a6ff';
      ctx.fill();
    });

    // X labels
    ctx.fillStyle = '#8b949e';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    const step = Math.max(1, Math.floor(timeData.length / 6));
    timeData.forEach((d, i) => {
      if (i % step === 0 || i === timeData.length - 1) {
        const label = d.period.includes(' ') ? d.period.split(' ')[1] : d.period;
        ctx.fillText(label, x(i), H - 6);
      }
    });
  }

  // Resize handler
  window.addEventListener('resize', () => {
    if (currentSite) loadData();
  });

  // Boot
  loadSites();
})();
