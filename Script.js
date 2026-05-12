// AI Skill Coach - front-end only
// Generates heuristic-based skill improvement plans in the browser.

const form = document.getElementById("coachForm");
const skillsEl = document.getElementById("skills");
const roleEl = document.getElementById("role");
const profEl = document.getElementById("proficiency");
const hoursEl = document.getElementById("hours");
const stylePrefEl = document.getElementById("stylePref");
const planArea = document.getElementById("planArea");
const generateBtn = document.getElementById("generateBtn");
const saveProfileBtn = document.getElementById("saveProfileBtn");
const profileNameEl = document.getElementById("profileName");
const loadLastBtn = document.getElementById("loadLastBtn");
const exportBtn = document.getElementById("exportBtn");
const importFile = document.getElementById("importFile");
const downloadTxt = document.getElementById("downloadTxt");
const clearBtn = document.getElementById("clearBtn");
const downloadRow = document.getElementById("downloadRow");

const STORAGE_KEY = "ai_skill_coach_profiles_v1";

let lastPlan = null;

function uuid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2,8); }

// utility resources templates (curated)
const RESOURCE_BANK = {
  "React": [
    {title:"Official React Docs", url:"https://reactjs.org/docs/getting-started.html"},
    {title:"React Tutorial (freeCodeCamp)", url:"https://www.freecodecamp.org/news/react-beginner-handbook/"},
    {title:"Build a Todo App (Project)", url:"https://reactjs.org/tutorial/tutorial.html"}
  ],
  "Data Structures": [
    {title:"GeeksForGeeks DS Playlist", url:"https://www.geeksforgeeks.org/data-structures/"},
    {title:"VisuAlgo (visualizations)", url:"https://visualgo.net/en"},
    {title:"Practice problems (LeetCode)", url:"https://leetcode.com/problemset/all/"}
  ],
  "Machine Learning": [
    {title:"Coursera ML (Andrew Ng)", url:"https://www.coursera.org/learn/machine-learning"},
    {title:"Hands-On ML book (recommend)", url:"https://www.oreilly.com/library/view/hands-on-machine-learning/9781492032632/"},
    {title:"Kaggle Learn", url:"https://www.kaggle.com/learn/overview"}
  ],
  "Algorithms": [
    {title:"Algorithm Design Manual", url:"https://algorithms-book.com/"},
    {title:"CS50 (Algorithms lectures)", url:"https://online-learning.harvard.edu/course/cs50s-introduction-computer-science"},
    {title:"Practice: Codeforces problems", url:"https://codeforces.com/"}
  ],
  "Default": [
    {title:"MDN Web Docs", url:"https://developer.mozilla.org/"},
    {title:"freeCodeCamp", url:"https://www.freecodecamp.org/"}
  ]
};

// generate plan core
function generatePlan({skills, role, proficiency, hoursPerWeek, stylePref}){
  // normalize skills list
  const skillsArr = skills.split(",").map(s=>s.trim()).filter(Boolean);
  if(skillsArr.length === 0) skillsArr.push("General Programming");

  // plan horizon and intensity
  const weeks = Math.max(4, Math.min(24, Math.round( (proficiency==="beginner"? 12 : (proficiency==="intermediate"? 8 : 6)) * (16/hoursPerWeek) )));
  const weeklyHours = Math.max(1, Math.round(hoursPerWeek));
  const totalHours = weeklyHours * weeks;

  // per-skill allocation
  const perSkillHours = Math.max(4, Math.round(totalHours / skillsArr.length));

  // produce weekly milestones and suggested projects
  const skillPlans = skillsArr.map(skill=>{
    // resources (choose known categories)
    const bankKey = Object.keys(RESOURCE_BANK).find(k=> skill.toLowerCase().includes(k.toLowerCase())) || "Default";
    const resources = RESOURCE_BANK[bankKey].slice(0,3);

    // sample project suggestions heuristics
    let projects = [];
    if(/react/i.test(skill)){
      projects = [
        "Build a Todo app with localStorage",
        "Create a portfolio site with React Router",
        "Implement a small CRUD app with fake API"
      ];
    } else if(/data|ds|structure/i.test(skill)){
      projects = [
        "Implement common data structures (stack, queue, tree) from scratch",
        "Solve 30 LeetCode medium problems",
        "Visualize algorithms (sorting, traversal) using JS"
      ];
    } else if(/ml|machine/i.test(skill)){
      projects = [
        "Train a simple regression model on a dataset",
        "Build classification pipeline and evaluate metrics",
        "Participate in a beginner Kaggle competition"
      ];
    } else {
      projects = [
        `Small project demonstrating ${skill} basics`,
        `Mini-challenge: build a simple tool using ${skill}`,
        `Read an in-depth tutorial and implement the examples`
      ];
    }

    // week breakdown (simple)
    const weeksForSkill = Math.max(2, Math.round(perSkillHours / weeklyHours) + 2);
    const weekly = [];
    for(let i=1;i<=Math.min(weeksForSkill, Math.max(2, Math.round(weeks/skillsArr.length))); i++){
      weekly.push({
        week: i,
        focus: i===1 ? `Foundations of ${skill}` : (i===2 ? `Core concepts & small exercises` : `Project & polish for ${skill}`),
        hours: Math.round(perSkillHours / weeksForSkill)
      });
    }

    return {skill, resources, projects, weekly};
  });

  // overall schedule
  const schedule = {
    weeks, weeklyHours, totalHours,
    learningStyle: stylePref,
    role,
    generatedAt: new Date().toISOString()
  };

  return {skills: skillPlans, schedule, rawInput:{skills:skillsArr, role, proficiency, hoursPerWeek, stylePref}};
}

// render plan to DOM
function renderPlan(plan){
  lastPlan = plan;
  planArea.innerHTML = "";
  downloadRow.style.display = "flex";

  // header summary
  const header = document.createElement("div");
  header.className = "plan";
  header.innerHTML = `
    <h3>Plan summary</h3>
    <div class="sub">Duration: <strong>${plan.schedule.weeks} weeks</strong> • Hours/week: <strong>${plan.schedule.weeklyHours}</strong> • Total hours: <strong>${plan.schedule.totalHours}</strong></div>
    <div class="sub">Target role: <strong>${plan.schedule.role || "—"}</strong> • Learning style: <strong>${plan.schedule.learningStyle}</strong></div>
  `;
  planArea.appendChild(header);

  // for each skill
  plan.skills.forEach(s=>{
    const card = document.createElement("div");
    card.className = "plan";
    const tags = `<span class="tag">${s.skill}</span>`;
    let inner = `<h3>${tags} Plan</h3>`;
    inner += `<div class="sub">Suggested weekly split: ${s.weekly.map(w=>`W${w.week} (${w.hours}h)`).join(" • ")}</div>`;

    inner += `<div class="step"><strong>Weekly milestones</strong><ol>`;
    s.weekly.forEach(w=>{
      inner += `<li><strong>Week ${w.week}:</strong> ${w.focus} — ${w.hours}h</li>`;
    });
    inner += `</ol></div>`;

    inner += `<div class="step"><strong>Suggested small projects:</strong><ul class="resource-list">`;
    s.projects.slice(0,3).forEach(p=> inner += `<li>${p}</li>`);
    inner += `</ul></div>`;

    inner += `<div class="step"><strong>Top resources:</strong><ul class="resource-list">`;
    s.resources.forEach(r=> inner += `<li><a href="${r.url}" target="_blank" rel="noopener">${r.title}</a></li>`);
    inner += `</ul></div>`;

    card.innerHTML = inner;
    planArea.appendChild(card);
  });

  // action tips
  const tips = document.createElement("div");
  tips.className = "plan";
  tips.innerHTML = `<h3>Actionable Tips</h3>
    <ul>
      <li>Break practice into focused sessions (25–50 mins) with short breaks.</li>
      <li>Do at least one small project every 2–4 weeks to reinforce learning.</li>
      <li>Track progress and adjust hours per week if you fall behind.</li>
    </ul>`;
  planArea.appendChild(tips);
}

// save/load profiles
function loadProfiles(){
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); } catch(e){ return []; }
}
function saveProfiles(profiles){ localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles)); }

document.getElementById("coachForm").addEventListener("submit", e=>{
  e.preventDefault();
  const payload = {
    skills: skillsEl.value,
    role: roleEl.value,
    proficiency: profEl.value,
    hoursPerWeek: Number(hoursEl.value),
    stylePref: stylePrefEl.value
  };
  const plan = generatePlan(payload);
  renderPlan(plan);
});

// save profile
saveProfileBtn.addEventListener("click", ()=>{
  const name = (profileNameEl.value || "").trim();
  if(!name){
    alert("Please enter a profile name to save.");
    return;
  }
  const profiles = loadProfiles();
  const payload = {
    id: uuid(),
    name,
    input: {
      skills: skillsEl.value,
      role: roleEl.value,
      proficiency: profEl.value,
      hoursPerWeek: Number(hoursEl.value),
      stylePref: stylePrefEl.value
    },
    createdAt: new Date().toISOString()
  };
  profiles.push(payload);
  saveProfiles(profiles);
  alert("Profile saved locally.");
  profileNameEl.value = "";
});

// load last profile
loadLastBtn.addEventListener("click", ()=>{
  const profiles = loadProfiles();
  if(profiles.length === 0){
    alert("No saved profiles found.");
    return;
  }
  const last = profiles[profiles.length - 1];
  skillsEl.value = last.input.skills;
  roleEl.value = last.input.role;
  profEl.value = last.input.proficiency;
  hoursEl.value = last.input.hoursPerWeek;
  stylePrefEl.value = last.input.stylePref;
  alert("Loaded profile: " + last.name);
});

// export JSON (last generated plan)
exportBtn.addEventListener("click", ()=>{
  if(!lastPlan){
    alert("No generated plan to export. Generate one first.");
    return;
  }
  const blob = new Blob([JSON.stringify(lastPlan, null, 2)], {type:"application/json"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = "skill_plan.json";
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
});

// import profile file (merge)
importFile.addEventListener("change", async (e)=>{
  const f = e.target.files[0];
  if(!f) return;
  try{
    const txt = await f.text();
    const obj = JSON.parse(txt);
    // if obj looks like a plan, show it
    if(obj && obj.skills){
      renderPlan(obj);
      alert("Imported plan displayed.");
    } else if(Array.isArray(obj)){
      // assume profiles array -> merge
      const stored = loadProfiles();
      const merged = stored.concat(obj);
      saveProfiles(merged);
      alert("Imported profiles merged into local storage.");
    } else {
      alert("Imported JSON not recognized.");
    }
  }catch(err){
    alert("Failed to import: " + err.message);
  } finally {
    importFile.value = "";
  }
});

// download plain text version
downloadTxt.addEventListener("click", ()=>{
  if(!lastPlan){
    alert("Generate a plan first.");
    return;
  }
  const txt = planToText(lastPlan);
  const blob = new Blob([txt], {type:"text/plain"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = "skill_plan.txt";
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
});

// clear plan
clearBtn.addEventListener("click", ()=>{
  planArea.innerHTML = `<p class="muted">No plan generated yet — fill the form and click <strong>Generate Plan</strong>.</p>`;
  lastPlan = null;
  downloadRow.style.display = "none";
});

// helper: plain text conversion
function planToText(plan){
  let out = `AI Skill Coach Plan\nGenerated: ${plan.schedule.generatedAt}\n\nSummary:\nDuration: ${plan.schedule.weeks} weeks\nHours/week: ${plan.schedule.weeklyHours}\nTotal hours: ${plan.schedule.totalHours}\n\n`;
  plan.skills.forEach(s=>{
    out += `== ${s.skill} ==\nWeekly milestones:\n`;
    s.weekly.forEach(w=> out += ` Week ${w.week}: ${w.focus} — ${w.hours}h\n`);
    out += `Projects:\n`;
    s.projects.slice(0,3).forEach(p=> out += ` - ${p}\n`);
    out += `Resources:\n`;
    s.resources.forEach(r=> out += ` - ${r.title}: ${r.url}\n`);
    out += `\n`;
  });
  out += `Tips:\n - Break practice into focused sessions (25–50 mins)\n - Build small projects every few weeks\n`;
  return out;
}
