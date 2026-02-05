document.addEventListener('DOMContentLoaded', () => {

  // ===== User and Storage =====
  let user = localStorage.getItem("streakfy_user");
  if (!user) {
    user = prompt("Enter your email to start Streakfy") || "guest";
    localStorage.setItem("streakfy_user", user);
  }

  const dataKey = `streakfy_data_${user}`;
  const saved = JSON.parse(localStorage.getItem(dataKey)) || {
    tasks: [],
    history: [],
    streak: 0,
    xp: 0
  };

  let { tasks = [], history = [], streak = 0, xp = 0 } = saved;
  let analyticsChart;

  // ===== Navigation =====
  window.showSection = id => {
    document.querySelectorAll(".section").forEach(s => s.classList.remove("active"));
    document.getElementById(id).classList.add("active");
  }
  window.goHome = () => showSection('home');

  // ===== Add Task =====
  window.addTask = () => {
    const input = document.getElementById("taskInput");
    const text = input.value.trim();
    if (!text) return;

    const todayStr = new Date().toISOString().split('T')[0];
    const task = { text, done: false, date: todayStr };
    tasks.push(task);

    input.value = "";
    renderTasks();
    saveData();
  }

  // ===== Render Tasks =====
  function renderTasks() {
    const list = document.getElementById("taskList");
    list.innerHTML = "";

    tasks.forEach((t, i) => {
      if (!t.done) {
        const li = document.createElement("li");
        li.innerHTML = `
          <span>${t.text}</span>
          <button onclick="completeTask(${i})">Done</button>
        `;
        list.appendChild(li);
      }
    });

    updateStats();
  }

  // ===== Complete Task =====
  window.completeTask = index => {
    if (tasks[index] && !tasks[index].done) {
      tasks[index].done = true;
      xp += 10;

      const todayStr = new Date().toISOString().split('T')[0];
      if (!history.includes(todayStr)) history.push(todayStr);

      renderTasks();
      saveData();
    }
  }

  // ===== Stats & Streak =====
  function updateStats() {

    // Sort dates correctly
    history.sort((a, b) => new Date(a) - new Date(b));

    let newStreak = 0;
    const today = new Date().toISOString().split('T')[0];
    let dayCounter = new Date(today);

    for (let i = history.length - 1; i >= 0; i--) {
      const d = new Date(history[i]);
      const diff = Math.round((dayCounter - d) / (1000 * 60 * 60 * 24));

      if (diff === 0 || diff === 1) {
        newStreak++;
        dayCounter = new Date(d);
      } else break;
    }

    streak = newStreak;

    const completed = tasks.filter(t => t.done).length;
    const totalTasks = tasks.length;
    const consistency = totalTasks === 0 ? 0 : Math.round((completed / totalTasks) * 100);

    // Update UI safely
    const setText = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.innerText = val;
    };

    setText("streakCount", streak);
    setText("streakCount2", streak);
    setText("consistencyCount", consistency + "%");
    setText("consistencyCount2", consistency + "%");
    setText("growthCount", completed);
    setText("growthCount2", completed);
    setText("xpCount", xp);

    updateTree(consistency);
    drawHeatmap();
    updateBadges();
    drawAnalytics();
    drawCalendar();
  }

  function saveData() {
    localStorage.setItem(dataKey, JSON.stringify({ tasks, history, streak, xp }));
  }

  // ===== Tree =====
  function updateTree(consistency) {
    const tree = document.getElementById("tree");
    if (!tree) return;
    tree.className = "tree stage-" + Math.min(3, Math.floor(consistency / 25));
  }

  // ===== Heatmap =====
  function drawHeatmap() {
    const map = document.getElementById("heatmap");
    if (!map) return;

    map.innerHTML = "";
    const lastTasks = tasks.slice(-42);

    lastTasks.forEach(t => {
      const d = document.createElement("div");
      d.className = "day" + (t.done ? " active" : "");
      map.appendChild(d);
    });
  }

  // ===== Badges =====
  const badgesList = [
    { name: "First Task", condition: () => tasks.filter(t => t.done).length >= 1 },
    { name: "5 Tasks Completed", condition: () => tasks.filter(t => t.done).length >= 5 },
    { name: "10 Tasks Completed", condition: () => tasks.filter(t => t.done).length >= 10 },
    { name: "5-day Streak", condition: () => streak >= 5 },
    { name: "10-day Streak", condition: () => streak >= 10 }
  ];

  function updateBadges() {
    const container = document.getElementById("badges");
    if (!container) return;

    container.innerHTML = "";
    badgesList.forEach(b => {
      if (b.condition()) {
        const div = document.createElement("div");
        div.className = "badge";
        div.innerText = b.name;
        container.appendChild(div);
      }
    });
  }

  // ===== Analytics (Safe) =====
  function drawAnalytics() {
    const canvas = document.getElementById("analyticsChart");
    if (!canvas || typeof Chart === "undefined") return;

    const ctx = canvas.getContext("2d");

    const labels = tasks.map((t, i) => `Task ${i + 1}`);
    const dataPoints = tasks.map(t => t.done ? 10 : 0);

    if (analyticsChart) analyticsChart.destroy();

    analyticsChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'XP Earned',
          data: dataPoints
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true } }
      }
    });
  }
function drawCalendar() {
  const calendar = document.getElementById("calendar");
  const monthLabel = document.getElementById("calendarMonth");
  if (!calendar) return;

  calendar.innerHTML = "";

  const today = new Date();

  // Set month title like "February 2026"
  if (monthLabel) {
    const options = { month: "long", year: "numeric" };
    monthLabel.innerText = today.toLocaleDateString(undefined, options);
  }

  // Build last 42 days grid
  for (let i = 41; i >= 0; i--) {
    const day = new Date(today);
    day.setDate(today.getDate() - i);

    const dayStr = day.toISOString().split('T')[0];
    const count = tasks.filter(t => t.done && t.date === dayStr).length;

    const div = document.createElement("div");
    div.className = "calendar-day";

    if (count > 0) {
      if (count === 1) div.style.background = "#b7f5c8";
      else if (count === 2) div.style.background = "#65e68f";
      else if (count === 3) div.style.background = "#22c55e";
      else div.style.background = "#166534";
    }

    div.title = `${dayStr} - ${count} task${count !== 1 ? 's' : ''}`;
    calendar.appendChild(div);
  }
}

  // ===== ENTER key support =====
  document.getElementById("taskInput").addEventListener("keypress", e => {
    if (e.key === "Enter") addTask();
  });

  // ===== Initialize =====
  renderTasks();
  updateStats();

});
