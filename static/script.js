const $ = selector => document.querySelector(selector);
const de = document.documentElement.lang === "de";
const motion = matchMedia("(prefers-reduced-motion: no-preference)");
const fine = matchMedia("(hover: hover) and (pointer: fine)");
const theme = $(".theme");
function updateTheme() {
  const light = document.documentElement.dataset.theme === "light";
  const label = de ? (light ? "Dunklen Modus einschalten" : "Hellen Modus einschalten")
                   : (light ? "Switch to dark mode" : "Switch to light mode");
  theme.setAttribute("aria-label", label);
  theme.title = label;
}
theme.onclick = () => {
  const name = document.documentElement.dataset.theme === "light" ? "dark" : "light";
  document.documentElement.dataset.theme = name;
  try { localStorage.setItem("theme", name); } catch {}
  updateTheme();
};
updateTheme();

const menu = $(".menu");
function menuOpen(open) {
  menu.setAttribute("aria-expanded", String(open));
  $("#nav").classList.toggle("open", open);
}
menu.onclick = e => {
  const open = menu.getAttribute("aria-expanded") !== "true";
  menuOpen(open);
  if (open && e?.detail === 0) $("#nav a").focus();
};
matchMedia("(max-width:800px)").addEventListener("change", () => menuOpen(false));
document.addEventListener("focusin", e => {
  if (menu.getAttribute("aria-expanded") === "true" && !e.target.closest("nav")) menuOpen(false);
});
document.addEventListener("click", e => {
  if (!menu.contains(e.target)) menuOpen(false);
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    menuOpen(false);
    menu.focus();
  }
});

function effects() {
  for (const node of document.querySelectorAll(".magnetic,.demo")) {
    node.onpointermove = e => {
      if (!motion.matches || !fine.matches || e.pointerType !== "mouse") return;
      const rect = node.getBoundingClientRect();
      const x = (e.clientX-rect.left)/rect.width, y = (e.clientY-rect.top)/rect.height;
      if (node.classList.contains("magnetic")) {
        node.style.translate = (x-.5)*6+"px "+(y-.5)*4+"px";
      } else {
        node.style.setProperty("--rx", (y-.5)*-5+"deg");
        node.style.setProperty("--ry", (x-.5)*6+"deg");
        node.style.setProperty("--x", x*100+"%");
        node.style.setProperty("--y", y*100+"%");
      }
    };
    node.onpointercancel = node.onpointerleave = () => {
      node.style.removeProperty("translate");
      for (const prop of ["--rx","--ry","--x","--y"]) node.style.removeProperty(prop);
    };
  }
}
effects();

function projects() {
  const tasks = [...document.querySelectorAll(".task-list input")];
  function showProgress() {
    const completed = tasks.filter(task => task.checked).length;
    $(".tasks progress").value = completed;
    $(".task-count").textContent = completed+" / "+tasks.length;
  }
  tasks.forEach(task => task.onchange = showProgress);
  showProgress();

  const resources = [...document.querySelectorAll(".config select")];
  function showPrice() {
    const total = resources.reduce((sum,select) => sum + Number(select.value),0);
    $(".cloud output").textContent = "CHF "+total;
  }
  resources.forEach(resource => resource.onchange = showPrice);
  showPrice();

  const questions = de ? [
    ["Was ist die Hauptstadt Kanadas?",["Toronto","Ottawa","Montréal"],1],
    ["Welcher Fluss fliesst durch Basel?",["Rhein","Aare","Reuss"],0],
    ["Wo liegt die Stadt Porto?",["Spanien","Italien","Portugal"],2]
  ] : [
    ["What is the capital of Canada?",["Toronto","Ottawa","Montréal"],1],
    ["Which river runs through Basel?",["Rhine","Aare","Reuss"],0],
    ["Where is the city of Porto?",["Spain","Italy","Portugal"],2]
  ];
  const answers = [...document.querySelectorAll(".answers button")], next = $(".next");
  let number = 0, score = 0;
  answers.forEach((button,i) => button.onclick = () => {
    const correct = questions[number][2], right = i === correct;
    if (right) score++;
    answers.forEach(a => a.disabled = true);
    answers[correct].className = "correct";
    if (!right) button.className = "wrong";
    let response = right ? (de ? "Richtig!" : "Correct!") : (de ? "Richtig ist " : "Answer is ")+answers[correct].textContent+".";
    const end = number === questions.length-1;
    $(".result span").textContent = response + (end ? " "+score+"/3" : "");
    next.firstChild.textContent = end ? (de ? "Nochmal " : "Replay ") : (de ? "Weiter " : "Next ");
    next.hidden = false;
    next.focus({preventScroll:true});
  });
  next.onclick = () => {
    number = (number+1)%questions.length;
    if (!number) score = 0;
    $(".quiz small").textContent = "0"+(number+1)+" / 03";
    $(".question").textContent = questions[number][0];
    answers.forEach((a,i) => {
      a.textContent = questions[number][1][i];
      a.disabled = false;
      a.className = "";
    });
    $(".result span").textContent = "";
    next.hidden = true;
    answers[0].focus({preventScroll:true});
  };
  let step = 0;
  const ticketActions = de ? ["Übernehmen","Ticket abschliessen","Neu starten"] : ["Assign to me","Resolve ticket","Reset"];
  $(".advance").onclick = () => {
    step = (step+1)%3;
    $(".advance span").textContent = ticketActions[step];
    document.querySelectorAll(".steps li").forEach((item,i) => {
      if (i === step) item.setAttribute("aria-current","step");
      else item.removeAttribute("aria-current");
      item.classList.toggle("done", i < step);
    });
  };
}

if ($(".hero")) {
  projects();
}

// Keep native disclosures on small screens and when JavaScript is unavailable.
function setupSkills(list) {
  const skills = [...list.querySelectorAll(".skill")];
  const summaries = skills.map(item => item.querySelector("summary"));
  let hoverTimer;
  function select(index) {
    clearTimeout(hoverTimer);
    skills.forEach((item, i) => { item.open = i === index; });
  }
  function layout() {
    if (list.hidden) return;
    const wide = list.clientWidth >= 520;
    if (wide === list.hasAttribute("data-browse")) return;
    clearTimeout(hoverTimer);
    list.toggleAttribute("data-browse", wide);
    if (wide) select(Math.max(0, skills.findIndex(item => item.open)));
  }
  summaries.forEach((summary, index) => {
    summary.addEventListener("click", e => {
      if (!list.hasAttribute("data-browse")) return;
      e.preventDefault();
      select(index);
    });
    summary.addEventListener("pointerenter", e => {
      if (e.pointerType !== "mouse" || !list.hasAttribute("data-browse")) return;
      if (list.querySelector(".skill-example a:focus-visible")) return;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => select(index), 100);
    });
    summary.addEventListener("pointerleave", () => clearTimeout(hoverTimer));
    summary.addEventListener("keydown", e => {
      const step = {ArrowDown:1, ArrowUp:-1}[e.key];
      if (!step || !list.hasAttribute("data-browse")) return;
      e.preventDefault();
      const next = (index + step + skills.length) % skills.length;
      select(next);
      summaries[next].focus();
    });
  });
  layout();
  new ResizeObserver(layout).observe(list);
  return layout;
}

if ($(".resume")) {
  const switcher = $(".skill-switch");
  const filters = [...switcher.querySelectorAll("button")];
  const groups = filters.map(button => document.getElementById(button.getAttribute("aria-controls")));
  const layouts = groups.map(setupSkills);
  function showSkills(index) {
    groups.forEach((group, i) => {
      group.hidden = i !== index;
      filters[i].setAttribute("aria-pressed", String(i === index));
    });
    layouts[index]();
  }
  filters.forEach((button, i) => {
    button.onclick = () => showSkills(i);
    button.onkeydown = e => {
      if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
      e.preventDefault();
      const next = (i + (e.key === "ArrowRight" ? 1 : -1) + filters.length) % filters.length;
      showSkills(next);
      filters[next].focus();
    };
  });
  switcher.hidden = false;
  showSkills(0);

  function openRole(){
    const target=document.getElementById(location.hash.slice(1));
    if(target?.matches("details.timeline-item")) target.open=true;
  }
  window.addEventListener("hashchange",openRole);
  openRole();

  // Preserve the visitor's expanded sections after printing the full résumé.
  let collapsed=[];
  window.addEventListener("beforeprint",()=>{
    collapsed=[...document.querySelectorAll("details.timeline-item:not([open])")];
    collapsed.forEach(item=>item.open=true);
  });
  window.addEventListener("afterprint",()=>{
    collapsed.forEach(item=>item.open=false);
  });
}
