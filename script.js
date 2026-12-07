const $ = (id) => document.getElementById(id);
const todayISO = () => new Date().toISOString().slice(0,10);
const dateLabel = (value) => value ? new Date(value + "T00:00:00").toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}) : "—";
const money = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");
const initials = (name) => (name || "?").trim().split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase();
const safe = (value) => String(value ?? "").replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid = (prefix) => prefix + Date.now().toString().slice(-7) + Math.floor(Math.random()*90+10);

const seed = {
  employees:[
    {id:"EMP1001",name:"Aarav Mehta",email:"aarav@example.com",phone:"9876543210",department:"Human Resources",designation:"HR Executive",joining:"2024-04-12",status:"Active",salary:42000},
    {id:"EMP1002",name:"Priya Sharma",email:"priya@example.com",phone:"9876543211",department:"Finance",designation:"Accountant",joining:"2023-11-06",status:"Active",salary:38000},
    {id:"EMP1003",name:"Kabir Singh",email:"kabir@example.com",phone:"9876543212",department:"IT",designation:"Frontend Developer",joining:"2024-08-19",status:"Active",salary:52000},
    {id:"EMP1004",name:"Ananya Gupta",email:"ananya@example.com",phone:"9876543213",department:"Marketing",designation:"Marketing Associate",joining:"2025-01-15",status:"On leave",salary:35000},
    {id:"EMP1005",name:"Rohan Verma",email:"rohan@example.com",phone:"9876543214",department:"Administration",designation:"Office Assistant",joining:"2022-07-01",status:"Active",salary:29000},
    {id:"EMP1006",name:"Meera Kapoor",email:"meera@example.com",phone:"9876543215",department:"Sales",designation:"Sales Executive",joining:"2025-03-10",status:"Active",salary:33000}
  ],
  departments:["Human Resources","Finance","IT","Marketing","Administration","Sales"],
  attendance:{},
  leaves:[
    {id:"LV101",employeeId:"EMP1004",type:"Casual Leave",from:todayISO(),to:todayISO(),reason:"Personal work",status:"Approved"},
    {id:"LV102",employeeId:"EMP1002",type:"Sick Leave",from:todayISO(),to:todayISO(),reason:"Not feeling well",status:"Pending"}
  ],
  payroll:[],
  reviews:[{id:"RV101",employeeId:"EMP1003",period:"Q3 2026",rating:5,feedback:"Consistently delivers quality work and supports the team."}],
  notices:[
    {id:"NT101",title:"Monthly team meeting",body:"The monthly team meeting will be held in the conference room on Friday at 11:00 AM.",date:todayISO()},
    {id:"NT102",title:"Office cleanliness reminder",body:"Please keep shared desks and meeting spaces tidy after use. Thank you for your cooperation.",date:todayISO()}
  ],
  settings:{company:"PeopleDesk Demo Company",admin:"Admin User"}
};
let db;
try { db = JSON.parse(localStorage.getItem("peopledeskData")) || structuredClone(seed); }
catch { db = JSON.parse(JSON.stringify(seed)); }
function persist(){localStorage.setItem("peopledeskData",JSON.stringify(db));}
function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove("show"),2600);}
function employee(id){return db.employees.find(e=>e.id===id);}
function statusClass(s){return String(s).toLowerCase().replace(/\s+/g,"-");}
function personCell(e){return `<div class="employee-cell"><div class="employee-avatar">${safe(initials(e.name))}</div><div><strong>${safe(e.name)}</strong><small>${safe(e.email)}</small></div></div>`;}
function emptyRow(cols,msg="No records found yet."){return `<tr><td colspan="${cols}" class="empty-state">${msg}</td></tr>`;}
function getAttendance(date){return db.attendance[date]||{};}
function approvedLeaveToday(id,date){return db.leaves.some(l=>l.employeeId===id&&l.status==="Approved"&&l.from<=date&&l.to>=date);}
function attendanceStatus(id,date){return getAttendance(date)[id] || (approvedLeaveToday(id,date)?"On leave":"Not marked");}

function navigate(page){
  document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active-page",p.id==="page-"+page));
  document.querySelectorAll(".nav-link[data-page]").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
  const active=document.querySelector(`.nav-link[data-page="${page}"]`);
  $("crumb").textContent=active?active.textContent.trim():page;
  $("sidebar").classList.remove("open");
  renderAll();
}
document.querySelectorAll(".nav-link[data-page]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.page)));
document.querySelectorAll("[data-goto]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.goto)));
$("mobileMenu").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
$("todayDate").textContent=new Date().toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short",year:"numeric"});

function renderDashboard(){
  const date=todayISO(), total=db.employees.length;
  const present=db.employees.filter(e=>attendanceStatus(e.id,date)==="Present").length;
  const leave=db.employees.filter(e=>attendanceStatus(e.id,date)==="On leave").length;
  const absent=total-present-leave;
  $("statEmployees").textContent=total;
  $("statPresent").textContent=present;
  $("statLeave").textContent=leave;
  $("statDepartments").textContent=db.departments.length;
  $("attendancePercent").textContent=(total?Math.round(present/total*100):0)+"%";
  $("attendanceDonut").style.background=`conic-gradient(#39ad82 ${total?present/total*360:0}deg,#edf0f5 0deg)`;
  $("legendPresent").textContent=present;$("legendLeave").textContent=leave;$("legendAbsent").textContent=absent;
  const recent=[...db.employees].sort((a,b)=>b.joining.localeCompare(a.joining)).slice(0,5);
  $("recentEmployees").innerHTML=recent.length?recent.map(e=>`<tr><td>${personCell(e)}</td><td>${safe(e.department)}</td><td>${dateLabel(e.joining)}</td><td><span class="status status-${statusClass(e.status)}">${safe(e.status)}</span></td></tr>`).join(""):emptyRow(4);
  $("departmentBars").innerHTML=makeBars(db.departments.map(d=>({name:d,count:db.employees.filter(e=>e.department===d).length})));
  $("dashboardNotices").innerHTML=db.notices.slice(0,3).map(n=>`<div class="notice-preview"><strong>${safe(n.title)}</strong><small>${dateLabel(n.date)}</small></div>`).join("")||'<p class="muted">No notices posted.</p>';
}
function makeBars(items){const max=Math.max(1,...items.map(x=>x.count));return items.length?items.map(x=>`<div class="bar-row"><span>${safe(x.name)}</span><div class="bar-track"><div class="bar-fill" style="width:${x.count/max*100}%"></div></div><strong>${x.count}</strong></div>`).join(""):'<p class="muted">Add departments to see team distribution.</p>';}

function renderEmployees(){
  const q=$("employeeSearch").value.toLowerCase(), dep=$("departmentFilter").value, status=$("statusFilter").value;
  const list=db.employees.filter(e=>(`${e.name} ${e.id} ${e.email}`.toLowerCase().includes(q))&&(!dep||e.department===dep)&&(!status||e.status===status));
  $("employeeCount").textContent=list.length;
  $("employeeTable").innerHTML=list.length?list.map(e=>`<tr><td>${personCell(e)}</td><td>${safe(e.id)}</td><td>${safe(e.department)}</td><td>${safe(e.designation)}</td><td>${dateLabel(e.joining)}</td><td><span class="status status-${statusClass(e.status)}">${safe(e.status)}</span></td><td><button class="action-btn" data-edit-employee="${e.id}">Edit</button><button class="action-btn" data-delete-employee="${e.id}">Delete</button></td></tr>`).join(""):emptyRow(7,"No matching employees. Try changing your search or filters.");
  $("departmentFilter").innerHTML='<option value="">All departments</option>'+db.departments.map(d=>`<option ${d===dep?"selected":""}>${safe(d)}</option>`).join("");
  document.querySelectorAll("[data-edit-employee]").forEach(b=>b.onclick=()=>openEmployee(employee(b.dataset.editEmployee)));
  document.querySelectorAll("[data-delete-employee]").forEach(b=>b.onclick=()=>deleteEmployee(b.dataset.deleteEmployee));
}
function renderAttendance(){
  const date=$("attendanceDate").value||todayISO(),q=$("attendanceSearch").value.toLowerCase();
  const rows=db.employees.filter(e=>`${e.name} ${e.id}`.toLowerCase().includes(q));
  const counts={Present:0,Absent:0,Late:0,"On leave":0};
  rows.forEach(e=>{const s=attendanceStatus(e.id,date);if(counts[s]!==undefined)counts[s]++;});
  $("attPresent").textContent=counts.Present;$("attAbsent").textContent=counts.Absent;$("attLate").textContent=counts.Late;$("attLeave").textContent=counts["On leave"];
  $("attendanceTable").innerHTML=rows.length?rows.map(e=>{const s=attendanceStatus(e.id,date);return `<tr><td>${personCell(e)}</td><td>${safe(e.department)}</td><td>${dateLabel(date)}</td><td><select class="attendance-select" data-att-id="${e.id}"><option ${s==="Present"?"selected":""}>Present</option><option ${s==="Absent"?"selected":""}>Absent</option><option ${s==="Late"?"selected":""}>Late</option><option ${s==="On leave"?"selected":""}>On leave</option></select></td></tr>`}).join(""):emptyRow(4);
}
function renderLeaves(){
  const filter=$("leaveStatusFilter").value;
  const list=db.leaves.filter(l=>!filter||l.status===filter);
  $("leaveTable").innerHTML=list.length?list.map(l=>{const e=employee(l.employeeId);return `<tr><td>${e?personCell(e):safe(l.employeeId)}</td><td>${safe(l.type)}</td><td>${dateLabel(l.from)}</td><td>${dateLabel(l.to)}</td><td>${safe(l.reason)}</td><td><span class="status status-${statusClass(l.status)}">${l.status}</span></td><td>${l.status==="Pending"?`<button class="action-btn" data-leave-action="Approved" data-id="${l.id}">Approve</button><button class="action-btn" data-leave-action="Rejected" data-id="${l.id}">Reject</button>`:"—"}</td></tr>`}).join(""):emptyRow(7);
  document.querySelectorAll("[data-leave-action]").forEach(b=>b.onclick=()=>{const l=db.leaves.find(x=>x.id===b.dataset.id);if(l){l.status=b.dataset.leaveAction;persist();renderAll();toast("Leave request "+l.status.toLowerCase()+".");}});
  $("leaveNavCount").textContent=db.leaves.filter(l=>l.status==="Pending").length;
}
function renderDepartments(){
  $("departmentCards").innerHTML=db.departments.map((d,i)=>`<article class="department-card"><div class="department-symbol">${["♧","₹","⌘","✧","▤","↗"][i%6]}</div><h3>${safe(d)}</h3><p>Department team</p><div class="department-meta"><span>${db.employees.filter(e=>e.department===d).length} employees</span><button class="text-button" data-delete-dept="${safe(d)}">Remove</button></div></article>`).join("")||'<p class="muted">No departments created.</p>';
  document.querySelectorAll("[data-delete-dept]").forEach(b=>b.onclick=()=>{const d=b.dataset.deleteDept;if(db.employees.some(e=>e.department===d)){toast("Move employees to another department before removing this one.");return;}db.departments=db.departments.filter(x=>x!==d);persist();renderAll();toast("Department removed.");});
}
function renderPayroll(){
  const total=db.payroll.reduce((s,p)=>s+Number(p.basic)+Number(p.allowances)-Number(p.deductions),0);
  $("payrollCount").textContent=db.payroll.length;$("payrollTotal").textContent=money(total);$("payrollAverage").textContent=money(db.payroll.length?Math.round(total/db.payroll.length):0);
  $("payrollTable").innerHTML=db.payroll.length?db.payroll.map(p=>{const e=employee(p.employeeId),net=Number(p.basic)+Number(p.allowances)-Number(p.deductions);return `<tr><td>${e?personCell(e):safe(p.employeeId)}</td><td>${money(p.basic)}</td><td>${money(p.allowances)}</td><td>${money(p.deductions)}</td><td><strong>${money(net)}</strong></td><td><button class="action-btn" data-delete-payroll="${p.id}">Delete</button></td></tr>`}).join(""):emptyRow(6,"No salary records. Use Add salary record to create one.");
  document.querySelectorAll("[data-delete-payroll]").forEach(b=>b.onclick=()=>{db.payroll=db.payroll.filter(p=>p.id!==b.dataset.deletePayroll);persist();renderAll();toast("Salary record deleted.");});
}
function renderPerformance(){
  $("performanceTable").innerHTML=db.reviews.length?db.reviews.map(r=>{const e=employee(r.employeeId);return `<tr><td>${e?personCell(e):safe(r.employeeId)}</td><td>${safe(r.period)}</td><td><strong>${"★".repeat(Number(r.rating))}</strong> <span class="muted">${r.rating}/5</span></td><td>${safe(r.feedback)}</td><td><button class="action-btn" data-delete-review="${r.id}">Delete</button></td></tr>`}).join(""):emptyRow(5,"No performance reviews yet.");
  document.querySelectorAll("[data-delete-review]").forEach(b=>b.onclick=()=>{db.reviews=db.reviews.filter(r=>r.id!==b.dataset.deleteReview);persist();renderAll();toast("Review deleted.");});
}
function renderNotices(){
  $("noticeGrid").innerHTML=db.notices.map(n=>`<article class="notice-card"><div class="notice-date">${dateLabel(n.date)}</div><h3>${safe(n.title)}</h3><p>${safe(n.body)}</p><div class="card-actions"><button class="action-btn" data-delete-notice="${n.id}">Delete notice</button></div></article>`).join("")||'<p class="muted">No notices posted yet.</p>';
  document.querySelectorAll("[data-delete-notice]").forEach(b=>b.onclick=()=>{db.notices=db.notices.filter(n=>n.id!==b.dataset.deleteNotice);persist();renderAll();toast("Notice deleted.");});
}
function renderReports(){
  $("reportEmployees").textContent=db.employees.length;$("reportDepartments").textContent=db.departments.length;$("reportLeaves").textContent=db.leaves.length;$("reportReviews").textContent=db.reviews.length;
  $("reportDepartmentBars").innerHTML=makeBars(db.departments.map(d=>({name:d,count:db.employees.filter(e=>e.department===d).length})));
  const active=db.employees.filter(e=>e.status==="Active").length,leave=db.employees.filter(e=>e.status==="On leave").length,inactive=db.employees.filter(e=>e.status==="Inactive").length;
  $("statusReport").innerHTML=[["Active",active],["On leave",leave],["Inactive",inactive]].map(([n,c])=>`<div class="report-status-row"><span>${n}</span><strong>${c}</strong></div>`).join("");
}
function renderAll(){renderDashboard();renderEmployees();renderAttendance();renderLeaves();renderDepartments();renderPayroll();renderPerformance();renderNotices();renderReports();}

const backdrop=$("modalBackdrop"),form=$("modalForm");
function openModal(title,fields,onSave,submit="Save record"){
  $("modalTitle").textContent=title;$("modalSubmit").textContent=submit;
  $("modalFields").innerHTML=fields.map(f=>{const full=f.full?" full":"";let control="";
    if(f.type==="select")control=`<select class="form-control" name="${f.name}" ${f.required===false?"":"required"}>${(f.options||[]).map(o=>`<option value="${safe(o.value??o)}" ${String(o.value??o)===String(f.value??"")?"selected":""}>${safe(o.label??o)}</option>`).join("")}</select>`;
    else if(f.type==="textarea")control=`<textarea class="form-control" name="${f.name}" ${f.required===false?"":"required"}>${safe(f.value||"")}</textarea>`;
    else control=`<input class="form-control" name="${f.name}" type="${f.type||"text"}" value="${safe(f.value??"")}" ${f.required===false?"":"required"} ${f.min!==undefined?`min="${f.min}"`:""} ${f.step?`step="${f.step}"`:""}>`;
    return `<label class="form-field${full}">${safe(f.label)}${control}</label>`;
  }).join("");
  form.onsubmit=e=>{e.preventDefault();const data=Object.fromEntries(new FormData(form).entries());onSave(data);closeModal();persist();renderAll();};
  backdrop.classList.add("show");
}
function closeModal(){backdrop.classList.remove("show");}
$("closeModal").onclick=closeModal;$("cancelModal").onclick=closeModal;
backdrop.addEventListener("click",e=>{if(e.target===backdrop)closeModal();});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeModal();});

function openEmployee(e=null){
  const edit=!!e;
  openModal(edit?"Edit employee":"Add new employee",[
    {name:"name",label:"Full name",value:e?.name||""},{name:"email",label:"Email address",type:"email",value:e?.email||""},
    {name:"phone",label:"Mobile number",value:e?.phone||"",type:"tel"},{name:"id",label:"Employee ID",value:e?.id||uid("EMP"),required:true},
    {name:"department",label:"Department",type:"select",value:e?.department||db.departments[0]||"",options:db.departments},
    {name:"designation",label:"Designation",value:e?.designation||""},{name:"joining",label:"Date of joining",type:"date",value:e?.joining||todayISO()},
    {name:"status",label:"Employment status",type:"select",value:e?.status||"Active",options:["Active","On leave","Inactive"]},
    {name:"salary",label:"Monthly basic salary (₹)",type:"number",min:0,value:e?.salary||0}
  ],d=>{if(db.employees.some(x=>x.id===d.id&&x.id!==e?.id)){toast("That employee ID already exists.");return;}const record={...d,salary:Number(d.salary)};if(edit)db.employees=db.employees.map(x=>x.id===e.id?record:x);else db.employees.push(record);toast(edit?"Employee updated.":"Employee added successfully.");},edit?"Update employee":"Add employee");
}
function deleteEmployee(id){const e=employee(id);if(!e)return;if(!confirm(`Delete ${e.name}'s employee record? Related history may remain in this demo.`))return;db.employees=db.employees.filter(x=>x.id!==id);persist();renderAll();toast("Employee deleted.");}
document.querySelectorAll("[data-open-employee]").forEach(b=>b.addEventListener("click",()=>openEmployee()));
$("employeeSearch").addEventListener("input",renderEmployees);$("departmentFilter").addEventListener("change",renderEmployees);$("statusFilter").addEventListener("change",renderEmployees);
$("attendanceDate").value=todayISO();$("attendanceDate").addEventListener("change",renderAttendance);$("attendanceSearch").addEventListener("input",renderAttendance);
$("saveAttendance").onclick=()=>{const date=$("attendanceDate").value;if(!date){toast("Please choose a date.");return;}db.attendance[date]={...(db.attendance[date]||{})};document.querySelectorAll("[data-att-id]").forEach(s=>db.attendance[date][s.dataset.attId]=s.value);persist();renderAll();toast("Attendance saved for "+dateLabel(date)+".");};
$("leaveStatusFilter").addEventListener("change",renderLeaves);
$("addLeaveBtn").onclick=()=>openModal("Create leave request",[
{name:"employeeId",label:"Employee",type:"select",options:db.employees.map(e=>({value:e.id,label:e.name+" ("+e.id+")"}))},
{name:"type",label:"Leave type",type:"select",options:["Casual Leave","Sick Leave","Earned Leave","Other"]},
{name:"from",label:"From date",type:"date",value:todayISO()},{name:"to",label:"To date",type:"date",value:todayISO()},
{name:"reason",label:"Reason",type:"textarea",full:true}
],d=>{db.leaves.unshift({...d,id:uid("LV"),status:"Pending"});toast("Leave request added.");});
$("addDepartmentBtn").onclick=()=>openModal("Add department",[{name:"name",label:"Department name"}],d=>{if(db.departments.some(x=>x.toLowerCase()===d.name.trim().toLowerCase())){toast("Department already exists.");return;}db.departments.push(d.name.trim());toast("Department added.");});
$("addPayrollBtn").onclick=()=>openModal("Add salary record",[
{name:"employeeId",label:"Employee",type:"select",options:db.employees.map(e=>({value:e.id,label:e.name+" ("+e.id+")"}))},
{name:"basic",label:"Basic salary (₹)",type:"number",min:0,value:0},{name:"allowances",label:"Allowances (₹)",type:"number",min:0,value:0},{name:"deductions",label:"Deductions (₹)",type:"number",min:0,value:0}
],d=>{db.payroll.push({...d,id:uid("PY"),basic:Number(d.basic),allowances:Number(d.allowances),deductions:Number(d.deductions)});toast("Salary record saved.");});
$("addReviewBtn").onclick=()=>openModal("Add performance review",[
{name:"employeeId",label:"Employee",type:"select",options:db.employees.map(e=>({value:e.id,label:e.name}))},
{name:"period",label:"Review period",value:"Q4 2026"},
{name:"rating",label:"Rating (1 to 5)",type:"number",min:1,value:4},
{name:"feedback",label:"Manager feedback",type:"textarea",full:true}
],d=>{const rating=Math.max(1,Math.min(5,Number(d.rating)));db.reviews.unshift({...d,rating,id:uid("RV")});toast("Performance review added.");});
function addNotice(){openModal("Publish a notice",[{name:"title",label:"Notice title"},{name:"date",label:"Publish date",type:"date",value:todayISO()},{name:"body",label:"Notice details",type:"textarea",full:true}],d=>{db.notices.unshift({...d,id:uid("NT")});toast("Notice published.");});}
$("addNoticeBtn").onclick=addNotice;$("quickNotice").onclick=addNotice;
$("printReport").onclick=()=>window.print();
$("saveSettings").onclick=()=>{db.settings.company=$("companyName").value;db.settings.admin=$("adminName").value;persist();toast("Workspace settings saved.");};
$("resetData").onclick=()=>{if(confirm("Reset all PeopleDesk demo data to its original sample?")){db=JSON.parse(JSON.stringify(seed));persist();renderAll();toast("Demo data has been reset.");}};
$("companyName").value=db.settings?.company||seed.settings.company;$("adminName").value=db.settings?.admin||seed.settings.admin;
renderAll();
