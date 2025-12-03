const tabs = document.querySelectorAll(".tab");
const sections = document.querySelectorAll(".content");
const introDiv = document.getElementById("conteudoIntroducao");
const runButton = document.getElementById("runButton");
const output = document.getElementById("saida");
const codeArea = document.getElementById("codigo");

const xpLabel = document.getElementById("xpLabel");
const levelLabel = document.getElementById("levelLabel");

const achievementsModal = document.getElementById("conquistasModal");
const achievementsList = document.getElementById("achievementsList");
const closeAch = document.getElementById("closeAch");
const conquistasBtn = document.getElementById("conquistasBtn");

function switchTab(tab){
  tabs.forEach(t=>t.classList.remove("active"));
  tab.classList.add("active");
  sections.forEach(s=>s.classList.remove("show"));
  const target = document.getElementById(tab.dataset.target);
  if(target) target.classList.add("show");
}

/* inicializa abas */
tabs.forEach(tab=>{
  tab.addEventListener("click", ()=> switchTab(tab));
});

/* carregar introducao */
fetch("/static/introducao.txt")
  .then(r=>r.text())
  .then(t=>{
    introDiv.innerHTML = t.replace(/\n/g, "<br>");
  })
  .catch(()=> introDiv.textContent = "Erro ao carregar introdução.");

/*SISTEMA DE AULAS EXPANDÍVEIS*/

const lessons = [
  { id: 1, title: "Introdução ao Python", file: "aula1.txt" },
  { id: 2, title: "Variáveis e Tipos de Dados", file: "aula2.txt" },
  { id: 3, title: "Operadores Matemáticos", file: "aula3.txt" },
  { id: 4, title: "Condicionais", file: "aula4.txt" },
  { id: 5, title: "Laços de Repetição", file: "aula5.txt" },
  { id: 6, title: "Listas", file: "aula6.txt" },
  { id: 7, title: "Funções", file: "aula7.txt" }
];

function renderLessons() {
  const list = document.getElementById("lessonsList");

  list.innerHTML = lessons.map(l => `
    <div class="lesson-card" data-file="${l.file}">
      <div class="lesson-header">
        <strong>${l.title}</strong>
        <button class="mini abrirAula">Abrir aula</button>
      </div>

      <!-- Aqui o conteúdo da aula será inserido -->
      <div class="aula-conteudo" style="display:none; margin-top:12px;"></div>
    </div>
  `).join("");

  document.querySelectorAll(".abrirAula").forEach(btn => {
    btn.addEventListener("click", () => {
      const card = btn.closest(".lesson-card");
      const conteudoBox = card.querySelector(".aula-conteudo");
      const file = card.dataset.file;

      // Se já estiver aberto → fechar
      if (conteudoBox.style.display === "block") {
        conteudoBox.style.display = "none";
        btn.textContent = "Abrir aula";
        return;
      }

      // Carregar texto da aula
      fetch(`/static/aulas/${file}`)
        .then(r => r.text())
        .then(texto => {

          // Formatando o texto em parágrafos e quebras
          const formatted = texto
            .split("\n\n")
            .map(p => `<p>${p.replace(/\n/g, "<br>")}</p>`)
            .join("");

          conteudoBox.innerHTML = formatted;
          conteudoBox.style.display = "block";
          btn.textContent = "Fechar aula";
        });
    });
  });
}

renderLessons();

/* ===== XP / Nível / Achievements (localStorage) ===== */
const STORAGE_KEY = "neon_compiler_user";

function loadState(){
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return { xp:0, level:1, achievements:[], inputs: [] };
  try { return JSON.parse(raw); } catch(e){ return { xp:0, level:1, achievements:[] }; }
}
function saveState(state){ localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
let state = loadState();
if (!state.inputs) state.inputs = [];

function xpToNext(level){
  return Math.floor(50 * Math.pow(1.6, level-1));
}
function recalcLevel(){
  let lvl = 1;
  let tempXp = state.xp;
  while(tempXp >= xpToNext(lvl)){
    tempXp -= xpToNext(lvl);
    lvl++;
    if (lvl>99) break;
  }
  state.level = lvl;
}
function refreshUI(){
  recalcLevel();
  xpLabel.textContent = state.xp;
  levelLabel.textContent = ` ${state.level} `;
  // achievements
  achievementsList.innerHTML = state.achievements.length ? state.achievements.map(a=>`<li>🏅 ${a}</li>`).join("") : "<li>— Nada ainda</li>";
  inputsList.innerHTML = state.inputs.length ? state.inputs.map(i=>`<li>❓ ${i.pergunta} <br>💬 ${i.resposta} <br>🕒 ${i.data}</li>`).join("") : "<li>— Nada ainda</li>";
}

refreshUI();

/* grant achievement helper */
function grantAchievement(name){
  if (!state.achievements.includes(name)){
    state.achievements.push(name);
    saveState(state);
    refreshUI();
    // pequeno popup
    alert("🏆 Conquista desbloqueada: " + name);
  }
}

/* ===== Exercícios simples e automação ===== */
const exercises = [
  {
    id: "e1",
    title: "Olá, mundo!",
    prompt: "Escreva um programa que imprima 'Olá, mundo!' usando print().",
    check: code => {
      if (!/print\s*\(/i.test(code)) return { ok:false, msg:"Use a função print()." };
      const low = code.toLowerCase();
      if (!low.includes("olá") && !low.includes("ola")) return { ok:false, msg:"A mensagem não contém 'Olá'." };
      return { ok:true, msg:"🎉 Certo! Você usou print e escreveu Olá!" };
    },
    xp: 10
  },
  {
    id: "e2",
    title: "Pergunte o nome",
    prompt: "Peça o nome do usuário com input() e imprima 'Olá, [nome]!'",
    check: code => {
      if (!/input\s*\(/i.test(code)) return { ok:false, msg:"Use input() para pedir o nome." };
      if (!/print\s*\(/i.test(code)) return { ok:false, msg:"Use print() para mostrar a saudação." };
      return { ok:true, msg:"👏 Boa! Você usou input() e print()." };
    },
    xp: 15
  },
  {
    id: "e3",
    title: "Contando 1 a 10",
    prompt: "Mostre os números de 1 a 10 usando um laço (for).",
    check: code => {
      if (!/for\s+/i.test(code) && !/while\s+/i.test(code)) return { ok:false, msg:"Use um laço (for ou while)." };
      // checagem simples por 1 e 10
      if (!/1/.test(code) || !/10/.test(code)) return { ok:false, msg:"Certifique-se de que o laço percorre de 1 a 10." };
      return { ok:true, msg:"✅ Laço detectado, boa!" };
    },
    xp: 20
  }
];

const exListDiv = document.getElementById("exList");
function renderExercises(){
  exListDiv.innerHTML = exercises.map(ex => `
    <div class="exercise-card" id="${ex.id}">
      <strong>${ex.title}</strong>
      <p class="small">${ex.prompt}</p>
      <div style="display:flex;gap:8px;margin-top:8px">
        <button class="mini run-ex" data-id="${ex.id}">Testar</button>
        <button class="mini insert-ex" data-id="${ex.id}">Inserir no editor</button>
        <span style="margin-left:auto;color:#9fe9ff;font-weight:700">${ex.xp} XP</span>
      </div>
    </div>
  `).join("");
  document.querySelectorAll(".run-ex").forEach(b=>{
    b.addEventListener("click", ()=> {
      const ex = exercises.find(e=>e.id===b.dataset.id);
      const res = ex.check(codeArea.value);
      if (res.ok){
        alert(res.msg + " (+ " + ex.xp + " XP)");
        state.xp += ex.xp;
        saveState(state);
        refreshUI();
        // small achievements
        if (ex.id === "e1") grantAchievement("Primeiro print()");
        if (ex.id === "e2") grantAchievement("Usou input()");
        if (state.xp >= 150) grantAchievement("150 XP — Persistência");
      } else {
        alert("❗ " + res.msg);
      }
    });
  });
  document.querySelectorAll(".insert-ex").forEach(b=>{
    b.addEventListener("click", ()=> {
      const ex = exercises.find(e=>e.id===b.dataset.id);
      codeArea.value = exampleFor(ex.id);
      switchTab(document.querySelector('.tab[data-target="compiler"]'));
    });
  });
}
function exampleFor(id){
  if (id==="e1") return `print("Olá, mundo!")`;
  if (id==="e2") return `nome = input("Qual seu nome? ") \nprint("Olá, " + nome + "!")`;
  if (id==="e3") return `for i in range(1,11):\n    print(i)`;
  return "";
}
renderExercises();

/* ===== Run button com suporte a múltiplos inputs ===== */
runButton.addEventListener("click", async () => {
  let code = codeArea.value;

  if (!code.trim()) {
    alert("Digite algum código primeiro.");
    return;
  }

  // Detecta todos os input()
  const regexInput = /input\s*\(.*?\)/g;
  const inputs = [...code.matchAll(regexInput)];

  // Se tiver input(), pergunta um por um no navegador
  if (inputs.length > 0) {
    for (let i = 0; i < inputs.length; i++) {
      const original = inputs[i][0];

      // pega a mensagem do input (entre aspas)
      let pergunta = original.match(/input\s*\((.*?)\)/)?.[1] || "";
      pergunta = pergunta.replace(/['"]/g, "").trim();

      if (!pergunta) pergunta = `Digite o valor ${i + 1}:`;

      const resposta = prompt(pergunta);

      // salva resposta no histórico
      state.inputs.push({
        pergunta: pergunta,
        resposta: resposta,
        data: new Date().toLocaleString()
      });

      saveState(state);

      // substitui SOMENTE o primeiro input encontrado
      code = code.replace(original, JSON.stringify(resposta));
    }
  }

  output.textContent = "⏳ Executando...";
  runButton.disabled = true;

  try {
    const body = new URLSearchParams();
    body.append("code", code);

    const response = await fetch("/run", { method: "POST", body });
    const result = await response.text();
    output.textContent = result || "[Sem saída]";

    if (/input\s*\(/i.test(code)) grantAchievement("Usou múltiplos input()!");
    if (/print\s*\(/i.test(code)) grantAchievement("Usou print() em execução");

  } catch {
    output.textContent = "❌ Erro ao executar o código.";
  }

  runButton.disabled = false;
});

/* ===== Save snippet (localStorage) ===== */
document.getElementById("saveSnippet").addEventListener("click", ()=>{
  const snippet = codeArea.value;
  if (!snippet.trim()){ alert("Nada para salvar."); return; }
  const key = "snippet_" + Date.now();
  localStorage.setItem(key, snippet);
  alert("Snippet salvo localmente.");
});

/* ===== Achievements modal controls ===== */
conquistasBtn.addEventListener("click", ()=> {
  achievementsModal.classList.remove("hidden");
});
closeAch.addEventListener("click", ()=> achievementsModal.classList.add("hidden"));

/* ===== Botão limpar histórico de inputs ===== */
document.getElementById("clearInputs").addEventListener("click", ()=>{
  if (confirm("Tem certeza que deseja apagar todas as respostas?")) {
      state.inputs = [];
      saveState(state);
      refreshUI();
      alert("Histórico apagado!");
  }
});

/* on load UI refresh */
refreshUI();
