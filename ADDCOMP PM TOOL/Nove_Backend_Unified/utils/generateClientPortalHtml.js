function generateClientPortalHtml({ client, resources, ganttDataMap, companyInfo }) {
  const companyName = companyInfo?.company_name || 'Client Portal';
  const companyLogo = companyInfo?.preview_logo || '';
  const clientName = client.company_name || client.contact_name || client.email;
  const generatedAt = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  const resourcesJson = JSON.stringify(resources);
  const ganttDataJson = JSON.stringify(ganttDataMap);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escHtml(clientName)} — Project Portal</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#f4f6f8;color:#1c252e;display:flex;height:100vh;overflow:hidden}
/* Sidebar */
#sidebar{width:240px;min-width:240px;background:#1c252e;color:#fff;display:flex;flex-direction:column;height:100vh;overflow-y:auto}
.sb-header{padding:20px 16px 12px;border-bottom:1px solid rgba(255,255,255,0.08)}
.sb-logo{display:flex;align-items:center;gap:10px;margin-bottom:12px}
.sb-logo img{height:32px;object-fit:contain}
.sb-logo-text{font-size:14px;font-weight:700;color:#fff}
.sb-client{font-size:11px;color:rgba(255,255,255,0.5);margin-top:4px}
.sb-company{font-size:12px;color:rgba(255,255,255,0.75);font-weight:600}
.sb-nav{padding:8px 0}
.sb-section{padding:16px 16px 4px;font-size:10px;font-weight:700;color:rgba(255,255,255,0.35);text-transform:uppercase;letter-spacing:0.08em}
.sb-item{display:flex;align-items:center;gap:10px;padding:9px 16px;cursor:pointer;font-size:13px;color:rgba(255,255,255,0.65);transition:all 0.15s;border:none;background:none;width:100%;text-align:left}
.sb-item:hover{background:rgba(255,255,255,0.07);color:#fff}
.sb-item.active{background:rgba(255,255,255,0.12);color:#fff;font-weight:600}
.sb-item .icon{width:18px;height:18px;flex-shrink:0;opacity:0.7}
.sb-item.active .icon{opacity:1}
.sb-divider{height:1px;background:rgba(255,255,255,0.08);margin:8px 16px}
.sb-footer{padding:12px 16px;border-top:1px solid rgba(255,255,255,0.08);margin-top:auto}
.sb-footer p{font-size:10px;color:rgba(255,255,255,0.3);line-height:1.5}
/* Main */
#main{flex:1;display:flex;flex-direction:column;overflow:hidden}
.topbar{background:#fff;border-bottom:1px solid #e5e8eb;padding:0 24px;height:56px;display:flex;align-items:center;justify-content:space-between;flex-shrink:0}
.topbar-title{font-size:16px;font-weight:700;color:#1c252e}
.topbar-badge{font-size:11px;background:#f0f7ff;color:#0066cc;padding:3px 10px;border-radius:20px;font-weight:600}
.content{flex:1;overflow-y:auto;padding:24px}
/* Views */
.view{display:none}
.view.active{display:block}
/* Dashboard cards */
.cards-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px}
.card{background:#fff;border-radius:12px;padding:20px;border:1px solid #e5e8eb;cursor:pointer;transition:all 0.2s;position:relative;overflow:hidden}
.card:hover{transform:translateY(-2px);box-shadow:0 8px 24px rgba(0,0,0,0.1);border-color:#0066cc}
.card-type{display:flex;align-items:center;gap:6px;margin-bottom:12px}
.card-type-badge{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;padding:3px 8px;border-radius:4px}
.badge-project{background:#e8f4ff;color:#0066cc}
.badge-work_package_group{background:#f0faf5;color:#00875a}
.badge-work_package{background:#fff8e6;color:#b25000}
.badge-task{background:#fdf0ff;color:#7c3aed}
.card-name{font-size:16px;font-weight:700;color:#1c252e;margin-bottom:8px;line-height:1.3}
.card-status{display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:600;padding:3px 10px;border-radius:20px;margin-bottom:12px}
.status-active,.status-in-progress,.status-open{background:#e8f4ff;color:#0066cc}
.status-done,.status-complete,.status-closed{background:#f0faf5;color:#00875a}
.status-hold,.status-blocked{background:#fff8e6;color:#b25000}
.status-default{background:#f4f6f8;color:#637381}
.card-dates{font-size:12px;color:#637381;margin-bottom:12px;display:flex;align-items:center;gap:6px}
.card-progress-label{display:flex;justify-content:space-between;font-size:11px;color:#637381;margin-bottom:4px}
.progress-bar{height:6px;background:#e5e8eb;border-radius:3px;overflow:hidden}
.progress-fill{height:100%;border-radius:3px;background:linear-gradient(90deg,#0066cc,#0097ff);transition:width 0.6s}
.card-footer{margin-top:12px;padding-top:12px;border-top:1px solid #f4f6f8;font-size:11px;color:#adb5bd}
.btn-gantt{display:inline-flex;align-items:center;gap:6px;background:#0066cc;color:#fff;border:none;border-radius:6px;padding:8px 16px;font-size:13px;font-weight:600;cursor:pointer;transition:background 0.15s;margin-top:14px}
.btn-gantt:hover{background:#0052a3}
/* Gantt */
.gantt-wrapper{background:#fff;border-radius:12px;border:1px solid #e5e8eb;overflow:hidden}
.gantt-toolbar{display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border-bottom:1px solid #e5e8eb;background:#f9fafb}
.gantt-toolbar h2{font-size:14px;font-weight:700;color:#1c252e}
.gantt-zoom{display:flex;gap:4px}
.zoom-btn{background:#fff;border:1px solid #dde1e6;border-radius:6px;padding:5px 12px;font-size:12px;font-weight:600;cursor:pointer;color:#637381;transition:all 0.15s}
.zoom-btn:hover{background:#0066cc;border-color:#0066cc;color:#fff}
.zoom-btn.active{background:#0066cc;border-color:#0066cc;color:#fff}
.back-btn{display:inline-flex;align-items:center;gap:6px;background:none;border:1px solid #dde1e6;border-radius:6px;padding:6px 12px;font-size:12px;font-weight:600;cursor:pointer;color:#637381;transition:all 0.15s;margin-bottom:14px}
.back-btn:hover{background:#f4f6f8}
.gantt-container{display:flex;overflow:hidden}
.gantt-left{width:280px;min-width:280px;border-right:1px solid #e5e8eb;overflow-y:auto;overflow-x:hidden}
.gantt-right{flex:1;overflow:auto}
.gantt-header{display:flex;border-bottom:1px solid #e5e8eb;background:#f9fafb;position:sticky;top:0;z-index:10}
.gantt-left-header{width:280px;min-width:280px;padding:8px 12px;font-size:11px;font-weight:700;color:#637381;text-transform:uppercase;letter-spacing:0.06em;border-right:1px solid #e5e8eb;background:#f9fafb;flex-shrink:0}
.gantt-timeline-header{flex:1;overflow:hidden;background:#f9fafb}
.month-headers{display:flex;position:relative}
.month-cell{border-right:1px solid #e5e8eb;padding:4px 0;text-align:center;font-size:11px;font-weight:600;color:#637381;white-space:nowrap;overflow:hidden;flex-shrink:0}
.day-headers{display:flex;border-top:1px solid #eee}
.day-cell{border-right:1px solid #f0f0f0;text-align:center;font-size:9px;color:#adb5bd;padding:2px 0;flex-shrink:0;overflow:hidden}
.day-cell.weekend{background:#fafafa}
.day-cell.today{background:#fff8e6;font-weight:700;color:#b25000}
.gantt-body{display:flex}
.gantt-name-col{width:280px;min-width:280px;border-right:1px solid #e5e8eb}
.gantt-bars-col{flex:1;position:relative}
.gantt-row{display:flex;align-items:center;border-bottom:1px solid #f4f6f8;overflow:hidden}
.gantt-row:hover{background:#f9fafb}
.gantt-row.type-project{background:#f0f7ff;border-bottom:1px solid #dde8f5}
.gantt-row.type-project:hover{background:#e8f2ff}
.gantt-row.type-work_package_group{background:#f9fafb}
.gantt-name-cell{width:280px;min-width:280px;display:flex;align-items:center;gap:6px;padding:0 12px;border-right:1px solid #e5e8eb;cursor:pointer;user-select:none;height:100%;flex-shrink:0}
.expand-btn{width:16px;height:16px;border:none;background:rgba(0,0,0,0.06);border-radius:3px;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:10px;flex-shrink:0;transition:transform 0.15s}
.expand-btn.open{transform:rotate(90deg)}
.name-text{flex:1;min-width:0}
.name-text .row-name{font-size:12px;font-weight:600;color:#1c252e;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.3}
.name-text .row-dates{font-size:10px;color:#adb5bd;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.name-text .row-assignee{font-size:10px;color:#637381;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.type-project .row-name{font-size:13px;font-weight:700;color:#0052a3}
.type-work_package_group .row-name{font-weight:600;color:#1c252e}
.gantt-bar-row{position:relative;border-bottom:1px solid #f4f6f8;flex-shrink:0}
.gantt-bar-row:hover{background:#f9fafb}
.gantt-bar-row.type-project{background:#f0f7ff;border-bottom:1px solid #dde8f5}
.gantt-bar{position:absolute;border-radius:4px;display:flex;align-items:center;padding:0 8px;white-space:nowrap;overflow:hidden;cursor:default;transition:opacity 0.15s}
.gantt-bar:hover{opacity:0.9}
.gantt-bar.type-project{background:linear-gradient(90deg,#1565c0,#1976d2);border-radius:6px}
.gantt-bar.type-work_package_group{background:linear-gradient(90deg,#00695c,#00897b)}
.gantt-bar.type-task{background:linear-gradient(90deg,#e65100,#ef6c00)}
.gantt-bar.type-subtask{background:linear-gradient(90deg,#6a1b9a,#8e24aa)}
.gantt-bar-label{font-size:10px;font-weight:600;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gantt-bar-progress{position:absolute;left:0;top:0;height:100%;background:rgba(0,0,0,0.2);border-radius:4px 0 0 4px;pointer-events:none}
.today-line{position:absolute;top:0;bottom:0;width:2px;background:#f59e0b;z-index:5;pointer-events:none}
.today-line::before{content:'Today';position:absolute;top:2px;left:4px;font-size:9px;font-weight:700;color:#b45309;white-space:nowrap}
.indent-1{padding-left:4px}
.indent-2{padding-left:20px}
.indent-3{padding-left:36px}
.empty-state{padding:48px 24px;text-align:center;color:#adb5bd}
.empty-state h3{font-size:15px;font-weight:600;margin-bottom:6px}
.page-header{margin-bottom:20px}
.page-header h1{font-size:20px;font-weight:700;color:#1c252e;margin-bottom:4px}
.page-header p{font-size:13px;color:#637381}
.no-data{color:#adb5bd;font-size:13px;text-align:center;padding:32px}
.gantt-outer{height:calc(100vh - 200px);display:flex;flex-direction:column}
.scroll-sync-wrapper{flex:1;display:flex;overflow:hidden}
.left-scroll{overflow-y:auto;overflow-x:hidden;width:280px;min-width:280px;flex-shrink:0;border-right:1px solid #e5e8eb}
.right-scroll{flex:1;overflow:auto}
.timeline-inner{position:relative}
</style>
</head>
<body>
<div id="sidebar">
  <div class="sb-header">
    <div class="sb-logo">
      ${companyLogo ? `<img src="${escHtml(companyLogo)}" alt="Logo" onerror="this.style.display='none'">` : ''}
      <span class="sb-logo-text">${escHtml(companyName)}</span>
    </div>
    <div class="sb-client">Client Portal</div>
    <div class="sb-company">${escHtml(clientName)}</div>
  </div>
  <div class="sb-nav">
    <div class="sb-section">Overview</div>
    <button class="sb-item active" id="nav-dashboard" onclick="showDashboard()">
      <svg class="icon" viewBox="0 0 24 24" fill="currentColor"><path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z"/></svg>
      Dashboard
    </button>
    ${resources.length > 0 ? `<div class="sb-divider"></div><div class="sb-section">Shared Resources</div>` : ''}
    ${resources.map(r => `
    <button class="sb-item" id="nav-gantt-${escHtml(r.share_uuid)}" onclick="showGantt('${escHtml(r.share_uuid)}')">
      ${resourceIcon(r.resource_type)}
      <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escHtml(r.display_name || 'Untitled')}</span>
    </button>`).join('')}
  </div>
  <div class="sb-footer">
    <p>Generated ${escHtml(generatedAt)}</p>
    <p>Offline snapshot</p>
  </div>
</div>

<div id="main">
  <div class="topbar">
    <span class="topbar-title" id="topbar-title">Dashboard</span>
    <span class="topbar-badge">${escHtml(clientName)}</span>
  </div>
  <div class="content">

    <!-- Dashboard View -->
    <div class="view active" id="view-dashboard">
      <div class="page-header">
        <h1>Shared Projects</h1>
        <p>${resources.length} resource${resources.length !== 1 ? 's' : ''} shared with you</p>
      </div>
      ${resources.length === 0 ? `<div class="empty-state"><h3>No shared resources</h3><p>No projects have been shared with you yet.</p></div>` : ''}
      <div class="cards-grid">
        ${resources.map(r => renderDashboardCard(r)).join('')}
      </div>
    </div>

    <!-- Gantt Views -->
    ${resources.map(r => renderGanttView(r)).join('')}

  </div>
</div>

<script>
const RESOURCES = ${resourcesJson};
const GANTT_DATA = ${ganttDataJson};

function showDashboard() {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.sb-item').forEach(v => v.classList.remove('active'));
  document.getElementById('view-dashboard').classList.add('active');
  document.getElementById('nav-dashboard').classList.add('active');
  document.getElementById('topbar-title').textContent = 'Dashboard';
}

function showGantt(shareUuid) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.sb-item').forEach(v => v.classList.remove('active'));
  const view = document.getElementById('view-gantt-' + shareUuid);
  if (view) view.classList.add('active');
  const nav = document.getElementById('nav-gantt-' + shareUuid);
  if (nav) nav.classList.add('active');
  const res = RESOURCES.find(r => r.share_uuid === shareUuid);
  document.getElementById('topbar-title').textContent = res ? (res.display_name || 'Gantt') : 'Gantt';
  if (view && !view.dataset.rendered) {
    renderGantt(shareUuid);
    view.dataset.rendered = '1';
  }
  syncScroll(shareUuid);
}

function renderGantt(shareUuid) {
  const ganttData = GANTT_DATA[shareUuid];
  const res = RESOURCES.find(r => r.share_uuid === shareUuid);
  if (!ganttData || ganttData.length === 0) return;

  // Flatten rows
  const rows = [];
  function flatten(items, depth) {
    (items || []).forEach(item => {
      rows.push({ ...item, depth, visible: depth === 0 || true, expanded: true });
      if (item.children && item.children.length > 0) {
        flatten(item.children, depth + 1);
      }
    });
  }
  flatten(ganttData, 0);

  // Compute date range
  const today = new Date(); today.setHours(0,0,0,0);
  let minDate = null, maxDate = null;
  rows.forEach(r => {
    if (r.start) { const d = parseDate(r.start); if (!minDate || d < minDate) minDate = d; }
    if (r.end) { const d = parseDate(r.end); if (!maxDate || d > maxDate) maxDate = d; }
  });
  if (!minDate) minDate = new Date(today.getFullYear(), today.getMonth(), 1);
  if (!maxDate) maxDate = new Date(today.getFullYear(), today.getMonth() + 3, 0);
  // Add padding
  minDate = new Date(minDate.getFullYear(), minDate.getMonth(), 1);
  maxDate = new Date(maxDate.getFullYear(), maxDate.getMonth() + 1, 0);

  const totalDays = Math.max(daysBetween(minDate, maxDate) + 1, 30);
  const DAY_WIDTH = 28;
  const ROW_H = { 0: 52, 1: 40, 2: 34 };

  // Build months for header
  const months = [];
  let cur = new Date(minDate);
  while (cur <= maxDate) {
    const monthStart = new Date(cur.getFullYear(), cur.getMonth(), 1);
    const monthEnd = new Date(cur.getFullYear(), cur.getMonth() + 1, 0);
    const clampStart = monthStart < minDate ? minDate : monthStart;
    const clampEnd = monthEnd > maxDate ? maxDate : monthEnd;
    const days = daysBetween(clampStart, clampEnd) + 1;
    months.push({ label: clampStart.toLocaleDateString('en-US', {month:'short', year:'numeric'}), days });
    cur = new Date(cur.getFullYear(), cur.getMonth() + 1, 1);
  }

  // Build days
  const days = [];
  for (let i = 0; i < totalDays; i++) {
    const d = new Date(minDate.getTime() + i * 86400000);
    const isWeekend = d.getDay() === 0 || d.getDay() === 6;
    const isToday = d.getTime() === today.getTime();
    days.push({ num: d.getDate(), isWeekend, isToday, d });
  }

  const totalWidth = totalDays * DAY_WIDTH;

  // Today offset
  const todayOffset = daysBetween(minDate, today);

  // Build HTML
  let monthHtml = months.map(m =>
    \`<div class="month-cell" style="width:\${m.days * DAY_WIDTH}px">\${m.label}</div>\`
  ).join('');
  let dayHtml = days.map(d =>
    \`<div class="day-cell\${d.isWeekend?' weekend':''}\${d.isToday?' today':''}" style="width:\${DAY_WIDTH}px">\${d.num}</div>\`
  ).join('');

  let leftRows = '', barRows = '';
  rows.forEach((row, idx) => {
    const rh = ROW_H[Math.min(row.depth, 2)];
    const indent = row.depth * 16;
    const hasChildren = row.children && row.children.length > 0;
    const typeClass = 'type-' + (row.type || 'task');

    // Dates
    let dateStr = '';
    if (res && res.show_dates) {
      const s = row.start ? fmtDate(parseDate(row.start)) : null;
      const e = row.end ? fmtDate(parseDate(row.end)) : null;
      if (s && e) dateStr = s + ' — ' + e;
      else if (s) dateStr = 'From ' + s;
      else if (e) dateStr = 'Until ' + e;
    }

    leftRows += \`<div class="gantt-row \${typeClass}" style="height:\${rh}px" data-idx="\${idx}">
      <div class="name-text" style="padding: 0 12px 0 \${12 + indent}px">
        <div class="row-name">\${escH(row.name || 'Unnamed')}</div>
        \${dateStr ? \`<div class="row-dates">\${escH(dateStr)}</div>\` : ''}
        \${row.assignee && res && res.show_assignees ? \`<div class="row-assignee">\${escH(row.assignee)}</div>\` : ''}
      </div>
    </div>\`;

    // Bar
    let barHtml = '';
    if (row.start && row.end) {
      const s = parseDate(row.start);
      const e = parseDate(row.end);
      const left = Math.max(0, daysBetween(minDate, s)) * DAY_WIDTH;
      const barDays = Math.max(1, daysBetween(s, e) + 1);
      const width = barDays * DAY_WIDTH;
      const barType = row.type === 'work_package_group' ? 'type-work_package_group' :
                      row.type === 'project' ? 'type-project' :
                      row.depth >= 2 ? 'type-subtask' : 'type-task';
      const progress = (res && res.show_progress && row.progress != null) ? row.progress : 0;
      barHtml = \`<div class="gantt-bar \${barType}" style="left:\${left}px;width:\${width}px;top:50%;transform:translateY(-50%);height:\${rh - 14}px">
        \${progress > 0 ? \`<div class="gantt-bar-progress" style="width:\${progress}%"></div>\` : ''}
        <span class="gantt-bar-label" style="position:relative;z-index:1">\${escH(row.name || '')}</span>
      </div>\`;
    }

    barRows += \`<div class="gantt-bar-row \${typeClass}" style="height:\${rh}px;width:\${totalWidth}px;position:relative;">
      \${barHtml}
    </div>\`;
  });

  const todayHtml = todayOffset >= 0 && todayOffset <= totalDays
    ? \`<div class="today-line" style="left:\${todayOffset * DAY_WIDTH}px"></div>\`
    : '';

  const leftEl = document.getElementById('gantt-left-' + shareUuid);
  const rightEl = document.getElementById('gantt-right-' + shareUuid);
  const timelineHeader = document.getElementById('gantt-thead-' + shareUuid);
  if (!leftEl || !rightEl) return;

  leftEl.innerHTML = leftRows;
  rightEl.innerHTML = \`<div style="width:\${totalWidth}px;position:relative">\${todayHtml}\${barRows}</div>\`;
  if (timelineHeader) timelineHeader.innerHTML = \`
    <div class="month-headers">\${monthHtml}</div>
    <div class="day-headers">\${dayHtml}</div>
  \`;
}

function syncScroll(shareUuid) {
  const leftEl = document.getElementById('gantt-left-' + shareUuid);
  const rightEl = document.getElementById('gantt-right-' + shareUuid);
  if (!leftEl || !rightEl) return;
  let syncing = false;
  leftEl.addEventListener('scroll', () => {
    if (syncing) return; syncing = true;
    rightEl.scrollTop = leftEl.scrollTop;
    syncing = false;
  });
  rightEl.addEventListener('scroll', () => {
    if (syncing) return; syncing = true;
    leftEl.scrollTop = rightEl.scrollTop;
    syncing = false;
  });
}

function parseDate(s) {
  if (!s) return null;
  const d = new Date(s);
  return isNaN(d) ? null : new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
function daysBetween(a, b) {
  return Math.round((b - a) / 86400000);
}
function fmtDate(d) {
  if (!d) return '';
  return d.toLocaleDateString('en-US', {month:'short', day:'numeric', year:'numeric'});
}
function escH(s) {
  if (s == null) return '';
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
</script>
</body>
</html>`;

  function escHtml(str) {
    if (str == null) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function resourceIcon(type) {
    const icons = {
      project: '<svg class="icon" viewBox="0 0 24 24" fill="currentColor"><path d="M20 6h-8l-2-2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2z"/></svg>',
      work_package_group: '<svg class="icon" viewBox="0 0 24 24" fill="currentColor"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 3c1.93 0 3.5 1.57 3.5 3.5S13.93 13 12 13s-3.5-1.57-3.5-3.5S10.07 6 12 6zm7 13H5v-.23c0-.62.28-1.2.76-1.58C7.47 15.82 9.64 15 12 15s4.53.82 6.24 2.19c.48.38.76.97.76 1.58V19z"/></svg>',
      work_package: '<svg class="icon" viewBox="0 0 24 24" fill="currentColor"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/></svg>',
      task: '<svg class="icon" viewBox="0 0 24 24" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/></svg>',
    };
    return icons[type] || icons.task;
  }

  function getStatusClass(status) {
    const s = (status || '').toLowerCase();
    if (s.includes('active') || s.includes('progress') || s.includes('open')) return 'status-active';
    if (s.includes('done') || s.includes('complete') || s.includes('closed')) return 'status-done';
    if (s.includes('hold') || s.includes('blocked')) return 'status-hold';
    return 'status-default';
  }

  function renderDashboardCard(r) {
    const progress = r.progress != null ? Math.round(r.progress) : null;
    const startDate = r.start_date ? new Date(r.start_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : null;
    const endDate = r.due_date ? new Date(r.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : null;
    const typeBadge = { project: 'Project', work_package_group: 'Work Package', work_package: 'Task', task: 'Task' }[r.resource_type] || r.resource_type;

    return `<div class="card" onclick="showGantt('${escHtml(r.share_uuid)}')">
      <div class="card-type">
        <span class="card-type-badge badge-${escHtml(r.resource_type)}">${escHtml(typeBadge)}</span>
      </div>
      <div class="card-name">${escHtml(r.display_name || 'Untitled')}</div>
      ${r.status ? `<div class="card-status ${getStatusClass(r.status)}">${escHtml(r.status)}</div>` : ''}
      ${r.show_dates && (startDate || endDate) ? `
      <div class="card-dates">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" style="opacity:0.5"><path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11zM7 10h5v5H7z"/></svg>
        ${startDate && endDate ? `${escHtml(startDate)} — ${escHtml(endDate)}` : startDate ? `From ${escHtml(startDate)}` : `Until ${escHtml(endDate)}`}
      </div>` : ''}
      ${r.show_progress && progress != null ? `
      <div class="card-progress-label">
        <span>Progress</span><span>${progress}%</span>
      </div>
      <div class="progress-bar"><div class="progress-fill" style="width:${progress}%"></div></div>` : ''}
      <button class="btn-gantt">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M3 3h18v2H3zm0 4h12v2H3zm0 4h18v2H3zm0 4h12v2H3zm0 4h18v2H3z"/></svg>
        View Gantt
      </button>
      <div class="card-footer">Shared ${new Date(r.shared_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div>
    </div>`;
  }

  function renderGanttView(r) {
    return `<div class="view" id="view-gantt-${escHtml(r.share_uuid)}">
      <button class="back-btn" onclick="showDashboard()">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
        Back to Dashboard
      </button>
      <div class="gantt-wrapper">
        <div class="gantt-toolbar">
          <h2>${escHtml(r.display_name || 'Gantt Chart')}</h2>
        </div>
        <div style="display:flex;border-bottom:1px solid #e5e8eb;background:#f9fafb">
          <div style="width:280px;min-width:280px;padding:8px 12px;font-size:11px;font-weight:700;color:#637381;text-transform:uppercase;letter-spacing:0.06em;border-right:1px solid #e5e8eb;flex-shrink:0">Task Name</div>
          <div style="flex:1;overflow:hidden" id="gantt-thead-${escHtml(r.share_uuid)}"></div>
        </div>
        <div class="scroll-sync-wrapper" style="max-height:calc(100vh - 260px)">
          <div class="left-scroll" id="gantt-left-${escHtml(r.share_uuid)}"></div>
          <div class="right-scroll" id="gantt-right-${escHtml(r.share_uuid)}"></div>
        </div>
      </div>
    </div>`;
  }
}

module.exports = { generateClientPortalHtml };
