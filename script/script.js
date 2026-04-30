/* ===================== HELPERS ===================== */
const $ = id => document.getElementById(id);
const rand = (a, b) => Math.floor(a + Math.random() * (b - a));
const randF = (a, b, d=2) => +(a + Math.random() * (b - a)).toFixed(d);
const fmt = n => n >= 1000 ? (n/1000).toFixed(1)+'k' : n;

/* ===================== CLOCK ===================== */
function updateClock() {
  const now = new Date();
  $('clock').textContent = now.toLocaleTimeString('uz-UZ');
  $('footerTime').textContent = 'Yangilandi: ' + now.toLocaleTimeString('uz-UZ');
}
setInterval(updateClock, 1000);
updateClock();

/* ===================== DATA ===================== */
let hourData = Array.from({length: 24}, (_, h) => {
  const v = Math.max(60, Math.round(350 + Math.sin((h - 8) / 3.2) * 280 + rand(-30, 30)));
  return { h, v, cv: randF(1.2, 7.5) };
});

/* ===================== SPARKLINES ===================== */
function drawSparkline(svgId, data, color) {
  const svg = d3.select('#' + svgId);
  svg.selectAll('*').remove();
  const W = 80, H = 40;
  const x = d3.scaleLinear().domain([0, data.length-1]).range([0, W]);
  const y = d3.scaleLinear().domain([d3.min(data), d3.max(data)]).range([H-4, 4]);
  const line = d3.line().x((_,i)=>x(i)).y(d=>y(d)).curve(d3.curveCatmullRom);
  const area = d3.area().x((_,i)=>x(i)).y0(H).y1(d=>y(d)).curve(d3.curveCatmullRom);
  const id = 'sg' + svgId;
  const defs = svg.append('defs');
  const g = defs.append('linearGradient').attr('id',id).attr('x1','0%').attr('y1','0%').attr('x2','0%').attr('y2','100%');
  g.append('stop').attr('offset','0%').attr('stop-color',color).attr('stop-opacity',0.5);
  g.append('stop').attr('offset','100%').attr('stop-color',color).attr('stop-opacity',0);
  svg.append('path').datum(data).attr('d',area).attr('fill',`url(#${id})`);
  svg.append('path').datum(data).attr('d',line).attr('fill','none').attr('stroke',color).attr('stroke-width',1.5);
}

const sparkData1 = Array.from({length:12},()=>rand(200,600));
const sparkData2 = Array.from({length:12},()=>rand(50000,120000));
const sparkData3 = Array.from({length:12},()=>randF(2.5,5.5));
const sparkData4 = Array.from({length:12},()=>rand(800,1600));

drawSparkline('spark1', sparkData1, '#3e8ef7');
drawSparkline('spark2', sparkData2, '#1db97a');
drawSparkline('spark3', sparkData3, '#e05a3a');
drawSparkline('spark4', sparkData4, '#f0a020');

/* ===================== LINE CHART ===================== */
const tooltip = $('tooltip');

function showTip(e, html) {
  tooltip.innerHTML = html;
  tooltip.style.display = 'block';
  tooltip.style.left = (e.clientX + 14) + 'px';
  tooltip.style.top  = (e.clientY - 10) + 'px';
}
function hideTip() { tooltip.style.display = 'none'; }

function drawLineChart() {
  const el = $('lineChart');
  const W = el.parentElement.clientWidth - 40;
  const H = 200;
  const m = {top:16, right:16, bottom:30, left:48};
  const w = W - m.left - m.right;
  const h = H - m.top - m.bottom;

  d3.select('#lineChart').selectAll('*').remove();
  const svg = d3.select('#lineChart').attr('viewBox', `0 0 ${W} ${H}`);
  const g = svg.append('g').attr('transform', `translate(${m.left},${m.top})`);

  const xS = d3.scaleLinear().domain([0,23]).range([0,w]);
  const yU = d3.scaleLinear().domain([0, d3.max(hourData, d=>d.v)*1.15]).range([h,0]);
  const yC = d3.scaleLinear().domain([0,10]).range([h,0]);

  // Grid
  g.selectAll('.gl').data(yU.ticks(5)).join('line')
    .attr('x1',0).attr('x2',w).attr('y1',d=>yU(d)).attr('y2',d=>yU(d))
    .attr('stroke','rgba(255,255,255,0.05)').attr('stroke-width',1);

  // Area gradient
  const defs = svg.append('defs');
  const grad = defs.append('linearGradient').attr('id','areaG').attr('x1','0%').attr('y1','0%').attr('x2','0%').attr('y2','100%');
  grad.append('stop').attr('offset','0%').attr('stop-color','#3e8ef7').attr('stop-opacity',0.25);
  grad.append('stop').attr('offset','100%').attr('stop-color','#3e8ef7').attr('stop-opacity',0);

  const area = d3.area().x(d=>xS(d.h)).y0(h).y1(d=>yU(d.v)).curve(d3.curveCatmullRom);
  const lineU = d3.line().x(d=>xS(d.h)).y(d=>yU(d.v)).curve(d3.curveCatmullRom);
  const lineC = d3.line().x(d=>xS(d.h)).y(d=>yC(d.cv)).curve(d3.curveCatmullRom);

  g.append('path').datum(hourData).attr('d',area).attr('fill','url(#areaG)');
  g.append('path').datum(hourData).attr('d',lineU).attr('fill','none').attr('stroke','#3e8ef7').attr('stroke-width',2);
  g.append('path').datum(hourData).attr('d',lineC).attr('fill','none').attr('stroke','#1db97a').attr('stroke-width',1.5).attr('stroke-dasharray','5 3');

  // Dots with tooltip
  g.selectAll('.pt').data(hourData).join('circle')
    .attr('class','pt').attr('cx',d=>xS(d.h)).attr('cy',d=>yU(d.v)).attr('r',3.5)
    .attr('fill','#3e8ef7').attr('stroke','#0a0c0f').attr('stroke-width',2)
    .attr('opacity',0)
    .on('mouseover', function(e,d) {
      d3.select(this).attr('opacity',1);
      showTip(e, `<b>${d.h}:00</b><br>Foydalanuvchilar: <b>${d.v}</b><br>Konversiya: <b>${d.cv}%</b>`);
    })
    .on('mousemove', function(e) { tooltip.style.left=(e.clientX+14)+'px'; tooltip.style.top=(e.clientY-10)+'px'; })
    .on('mouseout',  function() { d3.select(this).attr('opacity',0); hideTip(); });

  // Axis labels
  g.selectAll('.xl').data([0,4,8,12,16,20,23]).join('text')
    .attr('x',d=>xS(d)).attr('y',h+20).attr('text-anchor','middle')
    .attr('font-size',9).attr('fill','rgba(255,255,255,0.3)').attr('font-family',"'JetBrains Mono',monospace")
    .text(d=>`${d}:00`);

  g.selectAll('.yl').data(yU.ticks(5)).join('text')
    .attr('x',-8).attr('y',d=>yU(d)+4).attr('text-anchor','end')
    .attr('font-size',9).attr('fill','rgba(255,255,255,0.3)').attr('font-family',"'JetBrains Mono',monospace")
    .text(d=>fmt(d));
}

/* ===================== DONUT CHART ===================== */
const donutData = [
  { label: 'Organik', value: 38, color: '#3e8ef7' },
  { label: "To'g'ridan", value: 27, color: '#1db97a' },
  { label: 'Ijtimoiy', value: 19, color: '#f0a020' },
  { label: 'Email', value: 10, color: '#9f7eea' },
  { label: 'Boshqa', value: 6,  color: '#e05a3a' },
];

function drawDonut() {
  const el = $('donutChart');
  const W = el.parentElement.clientWidth - 40;
  const H = 200;
  const r = 72;

  d3.select('#donutChart').selectAll('*').remove();
  const svg = d3.select('#donutChart').attr('viewBox', `0 0 ${W} ${H}`);
  const cx = W * 0.42, cy = H / 2;
  const g = svg.append('g').attr('transform', `translate(${cx},${cy})`);

  const pie = d3.pie().value(d=>d.value).sort(null).padAngle(0.025);
  const arc = d3.arc().innerRadius(r*0.58).outerRadius(r);
  const arcH = d3.arc().innerRadius(r*0.55).outerRadius(r+6);

  g.selectAll('.da').data(pie(donutData)).join('path')
    .attr('class','da').attr('d',arc).attr('fill',d=>d.data.color)
    .attr('stroke','#0a0c0f').attr('stroke-width',2)
    .on('mouseover', function(e,d) {
      d3.select(this).transition().duration(150).attr('d',arcH(d));
      showTip(e, `<b>${d.data.label}</b><br>Ulushi: <b>${d.data.value}%</b>`);
    })
    .on('mousemove', function(e) { tooltip.style.left=(e.clientX+14)+'px'; tooltip.style.top=(e.clientY-10)+'px'; })
    .on('mouseout',  function(e,d) { d3.select(this).transition().duration(150).attr('d',arc(d)); hideTip(); });

  g.append('text').attr('text-anchor','middle').attr('y',-7)
    .attr('font-size',20).attr('font-weight','800').attr('fill','#e8eaf0')
    .attr('font-family',"'Syne',sans-serif").text('100%');
  g.append('text').attr('text-anchor','middle').attr('y',12)
    .attr('font-size',9).attr('fill','rgba(255,255,255,0.3)')
    .attr('font-family',"'JetBrains Mono',monospace").text('JAMI');

  // Legend
  const lx = cx + r + 18;
  const leg = svg.append('g').attr('transform', `translate(${lx}, ${cy - (donutData.length*22)/2})`);
  donutData.forEach((d,i) => {
    const row = leg.append('g').attr('transform',`translate(0,${i*24})`);
    row.append('rect').attr('width',8).attr('height',8).attr('rx',2).attr('fill',d.color).attr('y',-1);
    row.append('text').attr('x',13).attr('y',7.5).attr('font-size',10)
      .attr('fill','rgba(255,255,255,0.45)').attr('font-family',"'Syne',sans-serif")
      .text(`${d.label}  ${d.value}%`);
  });
}

/* ===================== BAR CHART ===================== */
function drawBarChart() {
  const el = $('barChart');
  const W = el.parentElement.clientWidth - 40;
  const H = 160;
  const m = {top:10, right:10, bottom:24, left:36};
  const w = W - m.left - m.right;
  const h = H - m.top - m.bottom;
  const data = hourData.slice(6, 22);
  const nowH = new Date().getHours();

  d3.select('#barChart').selectAll('*').remove();
  const svg = d3.select('#barChart').attr('viewBox', `0 0 ${W} ${H}`);
  const g = svg.append('g').attr('transform', `translate(${m.left},${m.top})`);

  const x = d3.scaleBand().domain(data.map(d=>d.h)).range([0,w]).padding(0.3);
  const y = d3.scaleLinear().domain([0, d3.max(data,d=>d.v)*1.15]).range([h,0]);

  g.selectAll('.yl2').data(y.ticks(4)).join('line')
    .attr('x1',0).attr('x2',w).attr('y1',d=>y(d)).attr('y2',d=>y(d))
    .attr('stroke','rgba(255,255,255,0.05)').attr('stroke-width',1);

  g.selectAll('.bar').data(data).join('rect')
    .attr('x',d=>x(d.h)).attr('y',d=>y(d.v)).attr('width',x.bandwidth())
    .attr('height',d=>h-y(d.v)).attr('rx',3)
    .attr('fill',d=>d.h===nowH ? '#3e8ef7' : 'rgba(62,142,247,0.25)')
    .on('mouseover', function(e,d) {
      d3.select(this).attr('fill','#5aa0ff');
      showTip(e, `<b>${d.h}:00</b><br>Trafik: <b>${d.v}</b>`);
    })
    .on('mousemove', function(e) { tooltip.style.left=(e.clientX+14)+'px'; tooltip.style.top=(e.clientY-10)+'px'; })
    .on('mouseout', function(e,d) {
      d3.select(this).attr('fill', d.h===nowH?'#3e8ef7':'rgba(62,142,247,0.25)');
      hideTip();
    });

  g.selectAll('.xl2').data(data.filter((_,i)=>i%3===0)).join('text')
    .attr('x',d=>x(d.h)+x.bandwidth()/2).attr('y',h+16).attr('text-anchor','middle')
    .attr('font-size',8.5).attr('fill','rgba(255,255,255,0.3)')
    .attr('font-family',"'JetBrains Mono',monospace").text(d=>`${d.h}:00`);

  g.selectAll('.yl3').data(y.ticks(4)).join('text')
    .attr('x',-6).attr('y',d=>y(d)+3.5).attr('text-anchor','end')
    .attr('font-size',8.5).attr('fill','rgba(255,255,255,0.3)')
    .attr('font-family',"'JetBrains Mono',monospace").text(d=>fmt(d));
}

/* ===================== DEVICES ===================== */
function renderDevices() {
  const devices = [
    { label: 'Mobil',     pct: 54, color: '#3e8ef7' },
    { label: 'Kompyuter', pct: 33, color: '#1db97a' },
    { label: 'Planshet',  pct: 13, color: '#f0a020' },
  ];
  $('devicesPanel').innerHTML = devices.map(d => `
    <div class="device-item">
      <div class="device-label">${d.label}</div>
      <div class="device-track">
        <div class="device-fill" style="width:${d.pct}%;background:${d.color}"></div>
      </div>
      <div class="device-pct" style="color:${d.color}">${d.pct}%</div>
    </div>
  `).join('');
}

/* ===================== GEO ===================== */
function renderGeo() {
  const geos = [
    { name: "O'zbekiston", pct: 41, x: '68%', y: '38%' },
    { name: 'Rossiya',      pct: 22, x: '55%', y: '22%' },
    { name: 'Qozogiston',   pct: 16, x: '60%', y: '32%' },
    { name: 'Germaniya',    pct: 11, x: '46%', y: '25%' },
    { name: 'Boshqa',       pct: 10, x: '30%', y: '48%' },
  ];

  $('mapDots').innerHTML = geos.map((g,i) => `
    <div class="map-dot" style="
      width:${8+g.pct/4}px;
      height:${8+g.pct/4}px;
      background:${['#3e8ef7','#1db97a','#f0a020','#9f7eea','#e05a3a'][i]};
      left:${g.x}; top:${g.y};
      transform:translate(-50%,-50%);
      animation-delay:${i*0.3}s;
    "></div>
  `).join('');

  $('geoList').innerHTML = geos.slice(0,3).map(g => `
    <div style="display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-bottom:1px solid rgba(255,255,255,0.05);">
      <span style="font-size:11px;color:rgba(255,255,255,0.45);">${g.name}</span>
      <div style="display:flex;align-items:center;gap:8px;">
        <div style="width:60px;height:3px;background:rgba(255,255,255,0.07);border-radius:2px;">
          <div style="width:${g.pct}%;height:3px;background:#3e8ef7;border-radius:2px;"></div>
        </div>
        <span style="font-size:10px;font-family:'JetBrains Mono',monospace;color:rgba(255,255,255,0.35);">${g.pct}%</span>
      </div>
    </div>
  `).join('');
}

/* ===================== TABLE ===================== */
function renderTable() {
  const pages = [
    { name: '/dashboard',  views: rand(4000,5500), time: '4:12', bounce: rand(18,28)+'%', status:'Yuqori',  s:'badge-green' },
    { name: '/products',   views: rand(2800,3800), time: '3:45', bounce: rand(28,38)+'%', status:'Normal',  s:'badge-blue'  },
    { name: '/blog',       views: rand(1900,2500), time: '5:20', bounce: rand(22,32)+'%', status:'Normal',  s:'badge-blue'  },
    { name: '/signup',     views: rand(1200,1700), time: '2:08', bounce: rand(42,55)+'%', status:'Past',    s:'badge-red'   },
    { name: '/pricing',    views: rand(800,1200),  time: '3:01', bounce: rand(35,48)+'%', status:'Normal',  s:'badge-blue'  },
    { name: '/contact',    views: rand(400,700),   time: '1:45', bounce: rand(55,68)+'%', status:"Juda past",s:'badge-red'  },
  ];
  const max = pages[0].views;
  $('pagesTable').innerHTML = pages.map(p => `
    <tr>
      <td style="font-family:'JetBrains Mono',monospace;color:var(--blue);font-size:12px;">${p.name}</td>
      <td>
        <div style="display:flex;align-items:center;gap:8px;">
          <span style="font-family:'JetBrains Mono',monospace;">${p.views.toLocaleString()}</span>
          <div class="progress-bar-bg"><div class="progress-bar" style="width:${Math.round(p.views/max*100)}%"></div></div>
        </div>
      </td>
      <td style="font-family:'JetBrains Mono',monospace;color:var(--text2);">${p.time}</td>
      <td style="font-family:'JetBrains Mono',monospace;color:var(--text2);">${p.bounce}</td>
      <td><span class="badge ${p.s}">${p.status}</span></td>
      <td>
        <svg width="50" height="20" id="mini${p.name.replace(/\//g,'')}"></svg>
      </td>
    </tr>
  `).join('');

  // Mini sparklines in table
  pages.forEach(p => {
    const id = 'mini'+p.name.replace(/\//g,'');
    const data = Array.from({length:8},()=>rand(p.views*0.6, p.views*1.4));
    const svg = d3.select('#'+id);
    const x = d3.scaleLinear().domain([0,7]).range([0,50]);
    const y = d3.scaleLinear().domain([d3.min(data),d3.max(data)]).range([18,2]);
    const line = d3.line().x((_,i)=>x(i)).y(d=>y(d)).curve(d3.curveCatmullRom);
    svg.append('path').datum(data).attr('d',line).attr('fill','none').attr('stroke','rgba(62,142,247,0.6)').attr('stroke-width',1.5);
  });
}

/* ===================== KPI UPDATE ===================== */
function updateKPIs() {
  const u = rand(12000, 13500);
  const r = rand(90000, 100000);
  const c = randF(3.2, 4.8);
  const s = rand(1100, 1400);
  $('kpi-users').textContent = u.toLocaleString();
  $('kpi-rev').textContent   = '$' + r.toLocaleString();
  $('kpi-conv').textContent  = c + '%';
  $('kpi-sess').textContent  = s.toLocaleString();
}

/* ===================== LIVE DATA UPDATE ===================== */
function liveUpdate() {
  const nowH = new Date().getHours();
  hourData = hourData.map(d => {
    if (d.h === nowH) {
      return { ...d, v: Math.max(50, d.v + rand(-25, 35)), cv: Math.max(0.5, +(d.cv + (Math.random()-0.5)*0.4).toFixed(2)) };
    }
    return d;
  });
  sparkData1.push(rand(200,600)); sparkData1.shift();
  sparkData2.push(rand(50000,120000)); sparkData2.shift();
  sparkData3.push(randF(2.5,5.5)); sparkData3.shift();
  sparkData4.push(rand(800,1600)); sparkData4.shift();

  drawSparkline('spark1', sparkData1, '#3e8ef7');
  drawSparkline('spark2', sparkData2, '#1db97a');
  drawSparkline('spark3', sparkData3, '#e05a3a');
  drawSparkline('spark4', sparkData4, '#f0a020');

  drawLineChart();
  drawBarChart();
  updateKPIs();
  renderTable();
}

/* ===================== INIT ===================== */
function init() {
  drawLineChart();
  drawDonut();
  drawBarChart();
  renderDevices();
  renderGeo();
  renderTable();
  updateKPIs();
}

init();
setInterval(liveUpdate, 4000);

// Responsive redraw
window.addEventListener('resize', () => {
  drawLineChart();
  drawDonut();
  drawBarChart();
});

// Sidebar nav interaction
document.querySelectorAll('.nav-item').forEach(item => {
  item.addEventListener('click', function() {
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    this.classList.add('active');
  });
});