const STORAGE_KEY = "lostlink_records_v1";
const CLAIMS_KEY = "lostlink_claims_v1";
const $ = (selector, root=document) => root.querySelector(selector);
const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];

const sampleRecords = [
  {id:"LL-10482",type:"Found",name:"Blue Hydro Flask",category:"Personal Items",description:"A blue insulated water bottle with a few small stickers near the bottom. Found beside the library study tables.",date:todayOffset(-1),location:"Main Library",reporter:"Jamie Cruz",email:"jamie@example.com",status:"Open",created:Date.now()-86400000},
  {id:"LL-10481",type:"Lost",name:"Black Wireless Earbuds",category:"Electronics",description:"Small black earbuds in a matte black charging case. The case has a tiny scratch on the lid.",date:todayOffset(-2),location:"Computer Laboratory",reporter:"Alex Reyes",email:"alex@example.com",status:"Open",created:Date.now()-172800000},
  {id:"LL-10480",type:"Found",name:"Student ID Lace",category:"Accessories",description:"A navy blue school ID lace with a small keychain attached. Turned in after class.",date:todayOffset(-3),location:"Building B, Room 204",reporter:"Taylor Santos",email:"taylor@example.com",status:"Pending Claim",created:Date.now()-259200000},
  {id:"LL-10479",type:"Lost",name:"Graphing Calculator",category:"School Supplies",description:"Dark gray scientific calculator with initials written on the back cover.",date:todayOffset(-4),location:"Math Building",reporter:"Morgan Lee",email:"morgan@example.com",status:"Open",created:Date.now()-345600000},
  {id:"LL-10478",type:"Found",name:"Silver Wristwatch",category:"Accessories",description:"A silver wristwatch with a round face. Found near the campus garden benches.",date:todayOffset(-5),location:"Campus Garden",reporter:"Jordan Lim",email:"jordan@example.com",status:"Claimed",created:Date.now()-432000000},
  {id:"LL-10477",type:"Lost",name:"Green Notebook",category:"School Supplies",description:"A forest green notebook with handwritten lecture notes and a name label inside.",date:todayOffset(-6),location:"Cafeteria",reporter:"Sam Garcia",email:"sam@example.com",status:"Open",created:Date.now()-518400000}
];

let records = loadArray(STORAGE_KEY, null);
let claims = loadArray(CLAIMS_KEY, []);
if (!records) { records = sampleRecords; saveRecords(); }
records.forEach(record => { delete record.emoji; });
if (records.length) saveRecords();

function todayOffset(days=0) {
  const d = new Date(); d.setDate(d.getDate()+days);
  const offset = d.getTimezoneOffset(); return new Date(d.getTime()-offset*60000).toISOString().slice(0,10);
}
function loadArray(key, fallback) {
  try { const value = localStorage.getItem(key); if (value === null) return fallback; const parsed = JSON.parse(value); return Array.isArray(parsed) ? parsed : fallback; }
  catch (error) { console.warn("LostLink storage could not be read:", error); return fallback; }
}
function saveRecords(){ try { localStorage.setItem(STORAGE_KEY, JSON.stringify(records)); } catch(e){ showToast("Unable to save. Browser storage may be full."); } }
function saveClaims(){ try { localStorage.setItem(CLAIMS_KEY, JSON.stringify(claims)); } catch(e){ showToast("Unable to save claim request."); } }
function escapeHTML(value=""){ return String(value).replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function makeId(prefix="LL"){ return `${prefix}-${Date.now().toString().slice(-6)}${Math.floor(Math.random()*90+10)}`; }
function statusClass(status){ return status==="Claimed"?"status-claimed":status==="Pending Claim"?"status-pending":"status-open"; }
function typeClass(type){ return type==="Lost"?"type-lost":"type-found"; }
function prettyDate(date){ if(!date)return "—"; return new Date(`${date}T00:00:00`).toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"}); }
function showToast(message){ const toast=$("#toast"); toast.textContent=message; toast.classList.add("show"); clearTimeout(showToast.timer); showToast.timer=setTimeout(()=>toast.classList.remove("show"),2800); }

function navigate(page){
  $$(".page").forEach(el=>el.classList.toggle("active",el.id===`page-${page}`));
  $$(".nav-link").forEach(el=>el.classList.toggle("active",el.dataset.page===page));
  const names={dashboard:"Dashboard",browse:"Browse Items",report:"Report an Item",records:"Manage Records",claims:"Claim Requests",help:"About & Help"};
  $("#breadcrumbCurrent").textContent=names[page]||"Dashboard";
  $("#sidebar").classList.remove("open");
  if(page==="dashboard")renderDashboard();
  if(page==="browse")renderBrowse();
  if(page==="records")renderRecords();
  if(page==="claims")renderClaims();
  window.scrollTo({top:0,behavior:"smooth"});
}
document.addEventListener("click",e=>{
  const nav=e.target.closest("[data-page]"); if(nav){e.preventDefault();navigate(nav.dataset.page);}
  if(e.target.matches("[data-close-modal]") || e.target.id==="itemModal") closeModal();
});
$("#mobileMenu").addEventListener("click",()=>$("#sidebar").classList.toggle("open"));

function renderDashboard(){
  $("#statTotal").textContent=records.length;
  $("#statLost").textContent=records.filter(r=>r.type==="Lost"&&r.status!=="Claimed").length;
  $("#statFound").textContent=records.filter(r=>r.type==="Found"&&r.status!=="Claimed").length;
  $("#statClaimed").textContent=records.filter(r=>r.status==="Claimed").length;
  const latest=[...records].sort((a,b)=>b.created-a.created).slice(0,5);
  $("#recentItems").innerHTML=latest.length?latest.map(r=>`<div class="recent-item"><div class="item-thumb"></div><div class="recent-main"><strong>${escapeHTML(r.name)}</strong><small>${escapeHTML(r.location)} · ${prettyDate(r.date)}</small></div><span class="status-pill ${statusClass(r.status)}">${escapeHTML(r.status)}</span></div>`).join(""):`<div class="empty-state"><span>📭</span><h3>No reports yet</h3><p>New reports will appear here.</p></div>`;
}

function renderBrowse(){
  const query=($("#searchInput").value||"").toLowerCase().trim(), type=$("#typeFilter").value, category=$("#categoryFilter").value, status=$("#statusFilter").value;
  const filtered=[...records].filter(r=>(type==="all"||r.type===type)&&(category==="all"||r.category===category)&&(status==="all"||r.status===status)&&[r.name,r.description,r.location,r.category,r.id].join(" ").toLowerCase().includes(query)).sort((a,b)=>b.created-a.created);
  $("#resultsCount").textContent=`${filtered.length} ${filtered.length===1?"item":"items"} found`;
  $("#browseItems").innerHTML=filtered.length?filtered.map(r=>itemCard(r)).join(""):`<div class="empty-state" style="grid-column:1/-1"><span>⌕</span><h3>No matching items</h3><p>Try changing your search or filters.</p></div>`;
}
function itemCard(r){
  const artClass=r.category==="Clothing"?"orange-art":r.category==="Accessories"?"purple-art":r.category==="Personal Items"?"green-art":"";
  return `<article class="item-card"><div class="card-art ${artClass}"><span class="type-pill ${typeClass(r.type)}">${r.type} item</span><span></span></div><div class="card-body"><h3>${escapeHTML(r.name)}</h3><p class="card-desc">${escapeHTML(r.description)}</p><div class="card-meta"><span>⌖ ${escapeHTML(r.location)}</span><span>${prettyDate(r.date)}</span></div><div class="card-bottom"><span class="status-pill ${statusClass(r.status)}">${escapeHTML(r.status)}</span><button class="small-btn" data-view="${r.id}">View details →</button></div></div></article>`;
}
$("#searchInput").addEventListener("input",renderBrowse);
["typeFilter","categoryFilter","statusFilter"].forEach(id=>$("#"+id).addEventListener("change",renderBrowse));
document.addEventListener("click",e=>{const view=e.target.closest("[data-view]");if(view)openItem(view.dataset.view);});

$("#reportForm").addEventListener("submit",e=>{
  e.preventDefault(); const form=e.currentTarget, data=new FormData(form), message=$("#formMessage"); message.textContent="";
  const type=data.get("reportType"), name=String(data.get("itemName")||"").trim(), category=data.get("category"), description=String(data.get("description")||"").trim(), date=data.get("itemDate"), location=String(data.get("location")||"").trim(), reporter=String(data.get("reporterName")||"").trim(), email=String(data.get("email")||"").trim();
  if(!name||!category||!description||!date||!location||!reporter||!email){message.textContent="Please complete all required fields.";return;}
  if(new Date(`${date}T00:00:00`)>new Date(`${todayOffset()}T23:59:59`)){message.textContent="The item date cannot be in the future.";return;}
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){message.textContent="Please enter a valid email address.";return;}
  if(description.length<8){message.textContent="Please provide a little more detail (at least 8 characters).";return;}
  const record={id:makeId(),type,name,category,description,date,location,reporter,email,status:"Open",created:Date.now()};
  records.push(record);saveRecords();form.reset();$("#formMessage").textContent="";
  openConfirmation(record);renderDashboard();
});
$("#reportForm [name=itemDate]").max=todayOffset();

function openModal(content){$("#modalContent").innerHTML=content;$("#itemModal").classList.remove("hidden");document.body.style.overflow="hidden";}
function closeModal(){$("#itemModal").classList.add("hidden");document.body.style.overflow="";}
function openConfirmation(r){
  openModal(`<div class="eyebrow">REPORT SUBMITTED</div><h2>You're helping an item find its way home!</h2><p class="muted">Your report has been saved successfully.</p><div class="detail-grid"><div><small>REFERENCE NUMBER</small><strong>${r.id}</strong></div><div><small>REPORT TYPE</small><strong>${r.type} item</strong></div><div><small>ITEM NAME</small><strong>${escapeHTML(r.name)}</strong></div><div><small>STATUS</small><strong>Open</strong></div></div><div class="modal-actions"><button class="secondary-btn" data-close-modal>Close</button><button class="primary-btn" data-modal-page="browse">Browse items →</button></div>`);
}
document.addEventListener("click",e=>{const p=e.target.closest("[data-modal-page]");if(p){closeModal();navigate(p.dataset.modalPage);}});

function openItem(id){
  const r=records.find(x=>x.id===id);if(!r)return;
  const claimButton=r.type==="Found"&&r.status!=="Claimed"?`<button class="primary-btn" data-claim="${r.id}">♡ Request to claim</button>`:"";
  openModal(`<div class="eyebrow">${r.type.toUpperCase()} ITEM · ${escapeHTML(r.id)}</div><h2 id="modalTitle">${escapeHTML(r.name)}</h2><div class="detail-emoji"></div><span class="status-pill ${statusClass(r.status)}">${escapeHTML(r.status)}</span><div class="detail-grid"><div><small>CATEGORY</small><strong>${escapeHTML(r.category)}</strong></div><div><small>DATE ${r.type==="Lost"?"LOST":"FOUND"}</small><strong>${prettyDate(r.date)}</strong></div><div><small>LOCATION</small><strong>${escapeHTML(r.location)}</strong></div><div><small>REPORTED BY</small><strong>${escapeHTML(r.reporter)}</strong></div></div><div class="detail-description">${escapeHTML(r.description)}</div><div class="modal-actions"><button class="secondary-btn" data-close-modal>Close</button>${claimButton}</div>`);
}
document.addEventListener("click",e=>{const btn=e.target.closest("[data-claim]");if(btn)openClaimForm(btn.dataset.claim);});
function openClaimForm(itemId){
  const r=records.find(x=>x.id===itemId);if(!r||r.status==="Claimed")return;
  openModal(`<div class="eyebrow">OWNERSHIP REQUEST</div><h2>Request to claim</h2><p class="muted">Tell the administrator why you believe this item belongs to you.</p><form id="claimForm" class="modal-form"><input type="hidden" name="itemId" value="${r.id}"><label class="field">Your full name <span class="required">*</span><input name="claimant" required maxlength="80" placeholder="Full name"></label><label class="field">Email address <span class="required">*</span><input type="email" name="claimEmail" required placeholder="name@example.com"></label><label class="field">Proof of ownership <span class="required">*</span><textarea name="proof" rows="3" required minlength="8" placeholder="Describe a detail only the owner would know..."></textarea></label><div class="modal-actions"><button type="button" class="secondary-btn" data-close-modal>Cancel</button><button class="primary-btn" type="submit">Submit request →</button></div></form>`);
  $("#claimForm").addEventListener("submit",e=>{
    e.preventDefault();const d=new FormData(e.currentTarget), claimant=String(d.get("claimant")).trim(), email=String(d.get("claimEmail")).trim(), proof=String(d.get("proof")).trim();
    if(!claimant||!email||proof.length<8){showToast("Please complete all fields with valid information.");return;}
    if(claims.some(c=>c.itemId===itemId&&c.email.toLowerCase()===email.toLowerCase()&&c.status==="Pending")){showToast("You already have a pending request for this item.");return;}
    claims.push({id:makeId("CL"),itemId,claimant,email,proof,status:"Pending",created:Date.now()});r.status="Pending Claim";saveClaims();saveRecords();closeModal();showToast("Claim request submitted successfully.");renderBrowse();renderDashboard();
  });
}

function renderRecords(){
  const q=($("#recordsSearch").value||"").toLowerCase().trim();
  const list=[...records].filter(r=>[r.name,r.id,r.location,r.reporter,r.type].join(" ").toLowerCase().includes(q)).sort((a,b)=>b.created-a.created);
  $("#recordsCount").textContent=`${list.length} ${list.length===1?"record":"records"}`;
  $("#recordsEmpty").classList.toggle("hidden",list.length>0);
  $("#recordsTable").innerHTML=list.map(r=>`<tr><td><div class="table-item"><span class="table-thumb"></span><span><strong>${escapeHTML(r.name)}</strong><br><small>${escapeHTML(r.id)}</small></span></div></td><td><span class="type-pill ${typeClass(r.type)}">${r.type}</span></td><td>${prettyDate(r.date)}</td><td>${escapeHTML(r.location)}</td><td><select class="status-select" data-status="${r.id}" aria-label="Update status for ${escapeHTML(r.name)}"><option ${r.status==="Open"?"selected":""}>Open</option><option ${r.status==="Pending Claim"?"selected":""}>Pending Claim</option><option ${r.status==="Claimed"?"selected":""}>Claimed</option></select></td><td class="actions-cell"><button class="icon-btn" title="Edit" aria-label="Edit ${escapeHTML(r.name)}" data-edit="${r.id}">✎</button><button class="icon-btn" title="Delete" aria-label="Delete ${escapeHTML(r.name)}" data-delete="${r.id}">⌫</button></td></tr>`).join("");
}
$("#recordsSearch").addEventListener("input",renderRecords);
document.addEventListener("change",e=>{
  const sel=e.target.closest("[data-status]");if(sel){const r=records.find(x=>x.id===sel.dataset.status);if(r){r.status=sel.value;saveRecords();showToast("Item status updated.");renderDashboard();}}
});
document.addEventListener("click",e=>{
  const edit=e.target.closest("[data-edit]");if(edit)openEditForm(edit.dataset.edit);
  const del=e.target.closest("[data-delete]");if(del)deleteRecord(del.dataset.delete);
});
function openEditForm(id){
  const r=records.find(x=>x.id===id);if(!r)return;
  openModal(`<div class="eyebrow">EDIT REPORT · ${r.id}</div><h2>Update item details</h2><form id="editForm" class="modal-form"><label class="field">Item name<input name="name" required maxlength="60" value="${escapeHTML(r.name)}"></label><label class="field">Category<select name="category">${["Electronics","Personal Items","Accessories","School Supplies","Clothing","Others"].map(c=>`<option ${r.category===c?"selected":""}>${c}</option>`).join("")}</select></label><label class="field">Description<textarea name="description" rows="3" required>${escapeHTML(r.description)}</textarea></label><label class="field">Location<input name="location" required value="${escapeHTML(r.location)}"></label><div class="modal-actions"><button type="button" class="secondary-btn" data-close-modal>Cancel</button><button class="primary-btn">Save changes</button></div></form>`);
  $("#editForm").addEventListener("submit",e=>{e.preventDefault();const d=new FormData(e.currentTarget);r.name=String(d.get("name")).trim();r.category=d.get("category");r.description=String(d.get("description")).trim();r.location=String(d.get("location")).trim();saveRecords();closeModal();renderRecords();renderDashboard();showToast("Record updated successfully.");});
}
function deleteRecord(id){
  const r=records.find(x=>x.id===id);if(!r)return;
  if(!confirm(`Delete "${r.name}" (${r.id})? This action cannot be undone.`))return;
  records=records.filter(x=>x.id!==id);claims=claims.filter(c=>c.itemId!==id);saveRecords();saveClaims();renderRecords();renderDashboard();showToast("Record deleted.");
}

function renderClaims(){
  const list=[...claims].sort((a,b)=>b.created-a.created);
  $("#claimsList").innerHTML=list.length?list.map(c=>{
    const item=records.find(r=>r.id===c.itemId);
    return `<article class="claim-card"><div class="claim-symbol">♡</div><div class="claim-info"><strong>${escapeHTML(c.claimant)} · ${item?escapeHTML(item.name):"Item no longer available"}</strong><p>${escapeHTML(c.email)} · ${prettyDate(todayOffset())}<br>Proof: ${escapeHTML(c.proof)}</p><p><span class="status-pill ${c.status==="Approved"?"status-claimed":c.status==="Rejected"?"status-open":"status-pending"}">${c.status}</span> <small>Request ${escapeHTML(c.id)}</small></p></div><div class="claim-actions">${c.status==="Pending"?`<button class="small-btn" data-claim-action="Approved" data-claim-id="${c.id}">Approve</button><button class="small-btn" data-claim-action="Rejected" data-claim-id="${c.id}">Reject</button>`:""}</div></article>`;
  }).join(""):`<div class="panel empty-state"><span>♡</span><h3>No claim requests yet</h3><p>Requests submitted for found items will appear here.</p></div>`;
}
document.addEventListener("click",e=>{
  const btn=e.target.closest("[data-claim-action]");if(!btn)return;
  const c=claims.find(x=>x.id===btn.dataset.claimId);if(!c)return;
  c.status=btn.dataset.claimAction;const r=records.find(x=>x.id===c.itemId);
  if(r){if(c.status==="Approved")r.status="Claimed";else if(!claims.some(x=>x.itemId===r.id&&x.status==="Pending"))r.status="Open";}
  saveClaims();saveRecords();renderClaims();renderDashboard();showToast(`Claim request ${c.status.toLowerCase()}.`);
});

$("#exportBtn").addEventListener("click",()=>{
  const blob=new Blob([JSON.stringify({records,claims,exportedAt:new Date().toISOString()},null,2)],{type:"application/json"});
  const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="lostlink-records.json";a.click();URL.revokeObjectURL(url);showToast("Records exported as JSON.");
});

// Initial render
renderDashboard();


document.addEventListener("DOMContentLoaded", function () {
  const loginScreen = $("#loginScreen");
  const app = $(".app-shell");
  const studentForm = $("#loginForm");
  const adminForm = $("#adminLoginForm");
  const loginError = $("#loginError");
  const adminError = $("#adminLoginError");
  const ADMIN_USERNAME = "admin";
  const ADMIN_PASSWORD = "LostLink2026";

  function setProfile(label, role, initials) {
    $(".profile strong").textContent = label;
    $(".profile small").textContent = role;
    $(".avatar").textContent = initials;
    $(".top-avatar").textContent = initials;
  }
  function enterApp(role, email) {
    sessionStorage.setItem("lostlinkRole", role);
    if (email) sessionStorage.setItem("lostlinkEmail", email);
    else sessionStorage.removeItem("lostlinkEmail");
    if (role === "admin") {
      setProfile("Administrator", "Administrator", "AD");
    } else {
      const username = email.split("@")[0];
      const displayName = username.replace(/[._-]/g, " ").replace(/\b\w/g, letter => letter.toUpperCase());
      const initials = displayName.split(" ").filter(Boolean).map(word => word[0]).join("").substring(0,2).toUpperCase();
      setProfile(displayName, "Student", initials || "ST");
      $(".welcome-row h1").textContent = "Welcome, " + displayName + "! ✦";
    }
    loginScreen.style.display = "none";
    app.classList.remove("login-locked");
    const isAdmin = role === "admin";
    $$('[data-page="records"], [data-page="claims"]').forEach(el => {
      el.classList.toggle("hidden", !isAdmin);
    });
    const claimsQuickAction = document.querySelector('.quick-action[data-page="claims"]');
    if (claimsQuickAction) claimsQuickAction.classList.toggle("hidden", !isAdmin);
    navigate("dashboard");
  }
  function showLogin(mode) {
    studentForm.classList.toggle("hidden", mode !== "student");
    adminForm.classList.toggle("hidden", mode !== "admin");
    $("#studentTab").classList.toggle("active", mode === "student");
    $("#adminTab").classList.toggle("active", mode === "admin");
    $("#loginIntro").textContent = mode === "admin" ? "Administrator access only." : "Enter your Gmail address to access the Lost and Found System.";
  }
  app.classList.add("login-locked");
  $("#studentTab").addEventListener("click", () => showLogin("student"));
  $("#adminTab").addEventListener("click", () => showLogin("admin"));
  studentForm.addEventListener("submit", function (event) {
    event.preventDefault();
    const email = $("#gmailInput").value.trim().toLowerCase();
    if (!/^[a-z0-9._%+-]+@gmail\.com$/i.test(email)) {
      loginError.textContent = "Please enter a valid Gmail address ending in @gmail.com.";
      return;
    }
    loginError.textContent = "";
    enterApp("student", email);
  });
  adminForm.addEventListener("submit", function (event) {
    event.preventDefault();
    const username = $("#adminUsername").value.trim();
    const password = $("#adminPassword").value;
    if (username !== ADMIN_USERNAME || password !== ADMIN_PASSWORD) {
      adminError.textContent = "Incorrect admin username or password.";
      return;
    }
    adminError.textContent = "";
    enterApp("admin");
  });
  $("#logoutBtn").addEventListener("click", function () {
    sessionStorage.removeItem("lostlinkRole");
    sessionStorage.removeItem("lostlinkEmail");
    loginScreen.style.display = "flex";
    app.classList.add("login-locked");
    $("#gmailInput").value = "";
    $("#adminUsername").value = "";
    $("#adminPassword").value = "";
    showLogin("student");
  });

  const savedRole = sessionStorage.getItem("lostlinkRole");
  if (savedRole === "admin") enterApp("admin");
  else if (savedRole === "student" && sessionStorage.getItem("lostlinkEmail")) enterApp("student", sessionStorage.getItem("lostlinkEmail"));
  else showLogin("student");
});

const originalNavigate = navigate;
navigate = function(page) {
  const role = sessionStorage.getItem("lostlinkRole");
  if ((page === "records" || page === "claims") && role !== "admin") {
    showToast("Administrator login is required to access this page.");
    return;
  }
  originalNavigate(page);
};
