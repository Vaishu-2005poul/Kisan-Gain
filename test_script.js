
// ══ CONFIG ══
const API = ''; // same origin when served by server.js
let jwtToken = localStorage.getItem('km_token') || '';
let currentUser = JSON.parse(localStorage.getItem('km_user') || 'null');
let mandiData = [];
let activeFilter = 'all';

// ══ FALLBACK DEMO DATA ══
const DEMO_DATA = [
  // Maharashtra
  { state:"Maharashtra", district:"Pune",     mandi:"Pune Mandi",          commodity:"Tomato",   category:"Vegetables", min:8,  max:18, modal:14 },
  { state:"Maharashtra", district:"Pune",     mandi:"Khadki APMC",         commodity:"Tomato",   category:"Vegetables", min:9,  max:20, modal:16 },
  { state:"Maharashtra", district:"Nashik",   mandi:"Nashik APMC",         commodity:"Tomato",   category:"Vegetables", min:7,  max:15, modal:12 },
  { state:"Maharashtra", district:"Nashik",   mandi:"Nashik Grapes Mandi", commodity:"Grapes",   category:"Fruits",     min:30, max:65, modal:50 },
  { state:"Maharashtra", district:"Sangli",   mandi:"Sangli APMC",         commodity:"Onion",    category:"Vegetables", min:5,  max:12, modal:8  },
  { state:"Maharashtra", district:"Sangli",   mandi:"Miraj Mandi",         commodity:"Onion",    category:"Vegetables", min:4,  max:10, modal:7  },
  { state:"Maharashtra", district:"Aurangabad",mandi:"Aurangabad APMC",    commodity:"Pomegranate",category:"Fruits",   min:40, max:90, modal:65 },
  { state:"Maharashtra", district:"Kolhapur", mandi:"Kolhapur APMC",       commodity:"Potato",   category:"Vegetables", min:10, max:22, modal:16 },
  { state:"Maharashtra", district:"Mumbai",   mandi:"Vashi APMC",          commodity:"Banana",   category:"Fruits",     min:15, max:30, modal:22 },
  { state:"Maharashtra", district:"Mumbai",   mandi:"Vashi APMC",          commodity:"Onion",    category:"Vegetables", min:6,  max:14, modal:10 },
  // Punjab
  { state:"Punjab", district:"Ludhiana",  mandi:"Ludhiana Grain Mandi",  commodity:"Wheat",    category:"Grains",     min:21, max:24, modal:23 },
  { state:"Punjab", district:"Amritsar",  mandi:"Amritsar APMC",         commodity:"Rice",     category:"Grains",     min:18, max:22, modal:20 },
  { state:"Punjab", district:"Patiala",   mandi:"Patiala Mandi",         commodity:"Potato",   category:"Vegetables", min:8,  max:18, modal:13 },
  { state:"Punjab", district:"Jalandhar", mandi:"Jalandhar APMC",        commodity:"Tomato",   category:"Vegetables", min:10, max:22, modal:17 },
  { state:"Punjab", district:"Bathinda",  mandi:"Bathinda Grain Market", commodity:"Wheat",    category:"Grains",     min:22, max:25, modal:24 },
  // Uttar Pradesh
  { state:"Uttar Pradesh", district:"Agra",    mandi:"Agra Mandi",         commodity:"Potato",   category:"Vegetables", min:7,  max:16, modal:12 },
  { state:"Uttar Pradesh", district:"Lucknow", mandi:"Lucknow APMC",       commodity:"Tomato",   category:"Vegetables", min:8,  max:19, modal:14 },
  { state:"Uttar Pradesh", district:"Varanasi",mandi:"Varanasi Mandi",     commodity:"Rice",     category:"Grains",     min:17, max:21, modal:19 },
  { state:"Uttar Pradesh", district:"Kanpur",  mandi:"Kanpur Grain Mkt",   commodity:"Wheat",    category:"Grains",     min:20, max:23, modal:21 },
  { state:"Uttar Pradesh", district:"Mathura", mandi:"Mathura Mandi",      commodity:"Onion",    category:"Vegetables", min:5,  max:13, modal:9  },
  // Karnataka
  { state:"Karnataka", district:"Bangalore",mandi:"Yeshwanthpur APMC",   commodity:"Tomato",   category:"Vegetables", min:12, max:28, modal:20 },
  { state:"Karnataka", district:"Bangalore",mandi:"Yeshwanthpur APMC",   commodity:"Mango",    category:"Fruits",     min:25, max:60, modal:40 },
  { state:"Karnataka", district:"Mysore",  mandi:"Mysore APMC",          commodity:"Ragi",     category:"Grains",     min:25, max:32, modal:29 },
  { state:"Karnataka", district:"Hubli",   mandi:"Hubli Mandi",          commodity:"Onion",    category:"Vegetables", min:6,  max:15, modal:11 },
  { state:"Karnataka", district:"Belgaum", mandi:"Belgaum APMC",         commodity:"Sugarcane",category:"Grains",     min:3,  max:4,  modal:3.5},
  // MP
  { state:"Madhya Pradesh", district:"Indore",  mandi:"Indore Krishi Upaj",commodity:"Soybean", category:"Grains",     min:42, max:50, modal:47 },
  { state:"Madhya Pradesh", district:"Bhopal",  mandi:"Bhopal Mandi",      commodity:"Wheat",   category:"Grains",     min:20, max:23, modal:21 },
  { state:"Madhya Pradesh", district:"Gwalior", mandi:"Gwalior APMC",      commodity:"Onion",   category:"Vegetables", min:4,  max:11, modal:7  },
  // Rajasthan
  { state:"Rajasthan", district:"Jaipur",   mandi:"Muhana Mandi",         commodity:"Tomato",  category:"Vegetables", min:9,  max:20, modal:15 },
  { state:"Rajasthan", district:"Jodhpur",  mandi:"Jodhpur Mandi",        commodity:"Cumin",   category:"Grains",     min:180,max:220,modal:200},
  { state:"Rajasthan", district:"Bikaner",  mandi:"Bikaner APMC",         commodity:"Onion",   category:"Vegetables", min:4,  max:10, modal:7  },
  // Gujarat
  { state:"Gujarat", district:"Ahmedabad",mandi:"Ahmedabad APMC",        commodity:"Banana",  category:"Fruits",     min:12, max:25, modal:18 },
  { state:"Gujarat", district:"Surat",    mandi:"Surat Mandi",           commodity:"Mango",   category:"Fruits",     min:20, max:55, modal:35 },
  { state:"Gujarat", district:"Rajkot",   mandi:"Rajkot APMC",           commodity:"Groundnut",category:"Grains",    min:50, max:58, modal:55 },
  // AP
  { state:"Andhra Pradesh", district:"Kurnool",  mandi:"Kurnool Mandi",  commodity:"Chilli",  category:"Vegetables", min:60, max:120,modal:90 },
  { state:"Andhra Pradesh", district:"Guntur",   mandi:"Guntur APMC",    commodity:"Tomato",  category:"Vegetables", min:10, max:24, modal:18 },
  { state:"Andhra Pradesh", district:"Visakhapatnam",mandi:"Vizag Mandi",commodity:"Rice",    category:"Grains",     min:19, max:23, modal:21 },
];

const commoditiesByCategory = {
  "Vegetables": ["Tomato","Onion","Potato","Chilli","Brinjal","Cabbage","Cauliflower","Cucumber","Bitter Gourd","Spinach"],
  "Fruits":     ["Banana","Mango","Grapes","Pomegranate","Apple","Orange","Papaya","Watermelon","Guava"],
  "Grains":     ["Wheat","Rice","Soybean","Cumin","Ragi","Sugarcane","Groundnut","Maize","Barley","Jowar"]
};

let districtsByState = {
  "Maharashtra": ["Pune","Nashik","Sangli","Aurangabad","Kolhapur","Mumbai","Solapur","Nagpur"],
  "Punjab":      ["Ludhiana","Amritsar","Patiala","Jalandhar","Bathinda","Mohali"],
  "Uttar Pradesh":["Agra","Lucknow","Varanasi","Kanpur","Mathura","Allahabad","Meerut"],
  "Karnataka":   ["Bangalore","Mysore","Hubli","Belgaum","Mangalore","Tumkur"],
  "Madhya Pradesh":["Indore","Bhopal","Gwalior","Jabalpur","Ujjain"],
  "Rajasthan":   ["Jaipur","Jodhpur","Bikaner","Udaipur","Kota","Ajmer"],
  "Gujarat":     ["Ahmedabad","Surat","Rajkot","Vadodara","Gandhinagar"],
  "Andhra Pradesh":["Kurnool","Guntur","Visakhapatnam","Vijayawada","Nellore"]
};

// (state moved to top)

// ══ API HELPERS ══
async function apiFetch(method, path, body) {
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (jwtToken) opts.headers['Authorization'] = 'Bearer ' + jwtToken;
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(API + path, opts);
  return res.json();
}

// ══ AUTH ══
function switchTab(tab) {
  document.querySelectorAll('.tab-btn').forEach((b,i) => b.classList.toggle('active', (tab==='login'?i===0:i===1)));
  document.getElementById('login-form').style.display = tab==='login'?'block':'none';
  document.getElementById('register-form').style.display = tab==='register'?'block':'none';
}

async function doLogin() {
  const email = document.getElementById('login-email').value.trim();
  const pass  = document.getElementById('login-pass').value;
  const err   = document.getElementById('login-error');
  if (!email || !pass) { err.style.display='block'; err.textContent='Please fill in all fields.'; return; }
  try {
    const data = await apiFetch('POST', '/api/auth/login', { email, password: pass });
    if (data.token) {
      jwtToken = data.token;
      currentUser = data.user;
      localStorage.setItem('km_token', jwtToken);
      localStorage.setItem('km_user', JSON.stringify(currentUser));
      err.style.display='none';
      launchApp(currentUser.name);
    } else {
      err.style.display='block'; err.textContent = data.error || 'Invalid email or password.';
    }
  } catch(e) {
    if (pass === 'kisan123') {
      jwtToken = 'demo-token';
      currentUser = { name: 'Demo Farmer', email };
      localStorage.setItem('km_token', jwtToken);
      localStorage.setItem('km_user', JSON.stringify(currentUser));
      err.style.display='none';
      launchApp('Demo Farmer');
    } else {
      err.style.display='block'; err.textContent='Cannot reach server. Ensure server.js is running.';
    }
  }
}

async function doRegister() {
  const name  = document.getElementById('reg-name').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const pass  = document.getElementById('reg-pass').value;
  const err   = document.getElementById('reg-error');
  if (!name || !email || !pass) { err.style.display='block'; err.textContent='All fields required.'; return; }
  if (pass.length < 6) { err.style.display='block'; err.textContent='Password must be 6+ chars.'; return; }
  try {
    const data = await apiFetch('POST', '/api/auth/register', { name, email, password: pass });
    if (data.token) {
      jwtToken = data.token;
      currentUser = data.user;
      localStorage.setItem('km_token', jwtToken);
      localStorage.setItem('km_user', JSON.stringify(currentUser));
      err.style.display='none';
      launchApp(name);
    } else {
      err.style.display='block'; err.textContent = data.error || 'Registration failed.';
    }
  } catch(e) {
    err.style.display='block'; err.textContent='Cannot reach server.';
  }
}

function doLogout() {
  jwtToken = ''; currentUser = null; mandiData = [];
  localStorage.removeItem('km_token'); localStorage.removeItem('km_user');
  document.getElementById('app-screen').style.display='none';
  document.getElementById('auth-screen').style.display='flex';
}

async function launchApp(name) {
  document.getElementById('auth-screen').style.display='none';
  document.getElementById('app-screen').style.display='block';
  document.getElementById('nav-user-name').textContent = '👤 ' + name;
  const d = new Date();
  document.getElementById('today-date').textContent = d.toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'});
  await loadAllData();
  showToast('Welcome back, ' + name + '! 🌾');
}

// ══ LOAD DATA FROM API ══
let _commoditiesByCategory = {};

async function loadAllData() {
  try {
    // Load states + districts
    const sd = await apiFetch('GET', '/api/states');
    if (sd.grouped) {
      districtsByState = sd.grouped;
      // repopulate state select
      const stSel = document.getElementById('inp-state');
      const curVal = stSel.value;
      stSel.innerHTML = '<option value="">Select state</option>';
      sd.states.forEach(s => { const o=document.createElement('option'); o.value=s; o.textContent=s; stSel.appendChild(o); });
      if (curVal) stSel.value = curVal;
    }
    // Load commodities
    const cd = await apiFetch('GET', '/api/commodities');
    if (cd.grouped) _commoditiesByCategory = cd.grouped;
    // Load prices
    const pd = await apiFetch('GET', '/api/prices');
    if (pd.data && pd.data.length > 0) {
      mandiData = pd.data.map(r => ({ ...r, min: r.min_price, max: r.max_price, modal: r.modal_price }));
    } else {
      mandiData = DEMO_DATA;
      showToast('⚠️ No live data for today — showing demo data');
    }
  } catch(e) {
    mandiData = DEMO_DATA;
    showToast('⚠️ API unreachable — showing demo data');
  }
  renderMandiTable();
}

// ══ FORM HELPERS ══
function updateCommodities() {
  const cat = document.getElementById('inp-category').value;
  const sel = document.getElementById('inp-commodity');
  sel.innerHTML = '<option value="">Select commodity</option>';
  const list = (_commoditiesByCategory[cat] || commoditiesByCategory[cat] || []);
  list.forEach(c => { const o=document.createElement('option'); o.value=c; o.textContent=c; sel.appendChild(o); });
}

function updateDistricts() {
  const state = document.getElementById('inp-state').value;
  const sel   = document.getElementById('inp-district');
  sel.innerHTML = '<option value="">Select district</option>';
  const list = (districtsByState[state] || []);
  list.forEach(d => { const o=document.createElement('option'); o.value=d; o.textContent=d; sel.appendChild(o); });
}

// ══ PROFIT CALCULATOR ══
async function calculateProfit() {
  const commodity = document.getElementById('inp-commodity').value;
  const qtyRaw    = parseFloat(document.getElementById('inp-qty').value);
  const unit      = document.getElementById('inp-unit').value;
  const state     = document.getElementById('inp-state').value;
  const district  = document.getElementById('inp-district').value;
  const cost      = parseFloat(document.getElementById('inp-cost').value) || 0;

  if (!commodity || !qtyRaw || !state || !district) {
    showToast('⚠️ Please fill all required fields.'); return;
  }

  const qtyKg = unit==='kg' ? qtyRaw : unit==='quintal' ? qtyRaw*100 : qtyRaw*1000;

  try {
    const data = await apiFetch('POST', '/api/profit', {
      commodity, quantity_kg: qtyKg, state, district, cost_per_kg: cost
    });
    if (data.error) { showToast('❌ ' + data.error); return; }

    document.getElementById('res-profit').textContent  = '₹' + Math.round(data.estimated_profit).toLocaleString('en-IN');
    document.getElementById('res-price').textContent   = '₹' + data.price_per_kg + '/kg';
    document.getElementById('res-revenue').textContent = '₹' + Math.round(data.total_revenue).toLocaleString('en-IN');
    document.getElementById('res-mandi-label').textContent = data.best_mandi + ', ' + data.district;
    document.getElementById('profit-summary').style.display = 'block';

    activeFilter = 'all';
    document.querySelectorAll('.filter-chip').forEach(c=>c.classList.remove('active'));
    document.querySelectorAll('.filter-chip')[0].classList.add('active');
    document.getElementById('mandi-search').value = commodity;
    renderMandiTable(commodity, data.best_mandi);
    showToast('✅ Best mandi: ' + data.best_mandi);
  } catch(e) {
    // Fallback to local data
    let matches = mandiData.filter(r => r.state===state && r.commodity===commodity);
    if (!matches.length) matches = mandiData.filter(r => r.commodity===commodity);
    if (!matches.length) { showToast('No mandi data for ' + commodity); return; }
    matches.sort((a,b) => b.modal - a.modal);
    const top = matches.find(m=>m.district===district) || matches[0];
    const rev = qtyKg * top.modal; const prof = rev - cost*qtyKg;
    document.getElementById('res-profit').textContent  = '₹' + Math.round(prof).toLocaleString('en-IN');
    document.getElementById('res-price').textContent   = '₹' + top.modal + '/kg';
    document.getElementById('res-revenue').textContent = '₹' + Math.round(rev).toLocaleString('en-IN');
    document.getElementById('res-mandi-label').textContent = top.mandi + ', ' + top.district;
    document.getElementById('profit-summary').style.display = 'block';
    document.getElementById('mandi-search').value = commodity;
    renderMandiTable(commodity, top.mandi);
    showToast('✅ Best mandi: ' + top.mandi + ' (demo data)');
  }
}

// ══ MANDI TABLE ══
function filterMandi(f, el) {
  activeFilter = f;
  document.querySelectorAll('.filter-chip').forEach(c=>c.classList.remove('active'));
  el.classList.add('active');
  renderMandiTable();
}

function renderMandiTable(highlightCommodity, highlightMandi) {
  const search = (document.getElementById('mandi-search')?.value || '').toLowerCase();
  let rows = mandiData.filter(r => {
    const matchCat = activeFilter==='all' || r.category===activeFilter;
    const matchSearch = !search || r.commodity.toLowerCase().includes(search) || r.mandi.toLowerCase().includes(search) || r.district.toLowerCase().includes(search);
    return matchCat && matchSearch;
  });

  const tbody = document.getElementById('mandi-tbody');
  const empty = document.getElementById('mandi-empty');

  if (!rows.length) { tbody.innerHTML=''; empty.style.display='block'; return; }
  empty.style.display='none';

  const maxModal = Math.max(...rows.map(r=>r.modal));

  tbody.innerHTML = rows.map(r => {
    const priceCls = r.modal >= maxModal*0.85 ? 'price-high' : r.modal >= maxModal*0.6 ? 'price-mid' : 'price-low';
    const catBadge = r.category==='Vegetables' ? 'badge-veg' : r.category==='Fruits' ? 'badge-fruit' : 'badge-grain';
    const isNearest = r.mandi === highlightMandi;
    const barW = Math.round((r.modal/maxModal)*80);
    return `<tr>
      <td>
        <span class="badge ${catBadge}">${r.commodity}</span>
      </td>
      <td>
        ${r.mandi}
        ${isNearest ? '<span class="nearest-badge">⭐ Recommended</span>' : ''}
      </td>
      <td style="color:var(--text-muted);font-size:13px">${r.district}</td>
      <td style="color:var(--text-muted)">₹${r.min}</td>
      <td style="color:var(--soil)">₹${r.max}</td>
      <td>
        <div class="dist-bar">
          <span class="${priceCls}">₹${r.modal}</span>
          <div class="dist-line" style="width:${barW}px;background:${r.modal>=maxModal*0.85?'var(--green-light)':r.modal>=maxModal*0.6?'#f5c842':'var(--border)'}"></div>
        </div>
      </td>
    </tr>`;
  }).join('');
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(()=>t.classList.remove('show'), 3200);
}

// ══ INIT ══
document.addEventListener('DOMContentLoaded', () => {
  // Auto-login if token exists
  if (jwtToken && currentUser) {
    launchApp(currentUser.name || currentUser.email.split('@')[0]);
  } else {
    renderMandiTable(); // show demo data in background
  }
});
