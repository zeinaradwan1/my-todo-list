const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const prioritySelect = document.getElementById("prioritySelect");
const dateInput = document.getElementById("dateInput");
const errorMsg = document.getElementById("errorMsg");
const taskList = document.getElementById("taskList");
const counter = document.getElementById("counter");
const clearBtn = document.getElementById("clearBtn");
const searchInput = document.getElementById("searchInput");
const sortSelect = document.getElementById("sortSelect");
const progressFill = document.getElementById("progressFill");
const progressText = document.getElementById("progressText");
const filterBtns = document.querySelectorAll(".filter-btn");
const themeBtn = document.getElementById("themeBtn");
const clock = document.getElementById("clock");
const greeting = document.getElementById("greeting");
const quote = document.getElementById("quote");

//data
let tasks = JSON.parse(localStorage.getItem("tasks")) ?? [];
let currentFilter = "all";
let draggedId = null; // the task being dragged
let editingId = null; // the task being edited

// save to localStorage and redraw the page
const update = () => {
  localStorage.setItem("tasks", JSON.stringify(tasks));
  render();
};

// get the task id from the row that was clicked
const getId = (event) => Number(event.target.closest("li").dataset.id);

//show everything on the page
const render = () => {
  // 1. filter by button, then by search box
  const search = searchInput.value.toLowerCase();
  let list = tasks.filter((t) => currentFilter === "all" || (currentFilter === "done") === t.done);
  list = list.filter((t) => t.text.toLowerCase().includes(search));

  // 2. sort
  const order = { high: 3, medium: 2, low: 1 };
  if (sortSelect.value === "date") list.sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999"));
  if (sortSelect.value === "priority") list.sort((a, b) => order[b.priority] - order[a.priority]);
  if (sortSelect.value === "name") list.sort((a, b) => a.text.localeCompare(b.text));

  // 3. draw the list
  taskList.replaceChildren();
  if (list.length === 0) {
    const empty = document.createElement("li");
    empty.textContent = "No tasks here yet!";
    empty.classList.add("empty-msg");
    taskList.append(empty);
  }

  const today = new Date().setHours(0, 0, 0, 0);
  list.forEach((task) => {
    const li = document.createElement("li");
    li.dataset.id = task.id;
li.draggable = task.id !== editingId;    li.classList.add("priority-" + task.priority);
    if (task.done) li.classList.add("done");
    if (!task.done && task.date && new Date(task.date) < today) li.classList.add("overdue");

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.done;
    checkbox.setAttribute("aria-label", "Mark task as done");

    // if this task is being edited show an input, otherwise show the text
    let text;
    if (task.id === editingId) {
      text = document.createElement("input");
      text.value = task.text;
      text.classList.add("edit-input");
      // save when the user clicks away
      text.addEventListener("blur", () => {
        if (editingId === null) return; // already saved
        if (text.value.trim() !== "") task.text = text.value.trim();
        editingId = null;
        update();
      });
      // Enter = save
      text.addEventListener("keydown", (event) => {
        if (event.key === "Enter") text.blur();
      });
    } else {
      text = document.createElement("span");
      text.classList.add("task-text");
      text.textContent = task.text;
    }

    const date = document.createElement("span");
    date.classList.add("task-date");
    if (task.date) date.textContent = new Date(task.date).toLocaleDateString();

    const del = document.createElement("button");
    del.classList.add("delete");
    del.textContent = "X";
    del.setAttribute("aria-label", "Delete task");

    li.append(checkbox, text, date, del);
    taskList.append(li);
    if (task.id === editingId) text.focus(); // put the cursor in the edit box
  });

  // 4. counter, clear button and progress bar
  const left = tasks.filter((t) => !t.done).length;
  counter.textContent = left === 1 ? "1 task left" : left + " tasks left";
  clearBtn.disabled = left === tasks.length;
  const percent = tasks.length ? Math.round((tasks.length - left) / tasks.length * 100) : 0;
  progressFill.style.width = percent + "%";
  progressText.textContent = percent + "%";
};

// ----- add task -----
taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = taskInput.value.trim();
  if (text === "") {
    errorMsg.textContent = "Please write a task first!";
    return;
  }
  errorMsg.textContent = "";
  tasks.push({ id: Date.now(), text: text, done: false, priority: prioritySelect.value, date: dateInput.value });
  update();
  taskForm.reset();
  taskInput.focus();
});

// ----- checkbox, delete and edit (event delegation on the list) -----
taskList.addEventListener("change", (event) => {
  if (event.target.type === "checkbox") {
    const task = tasks.find((t) => t.id === getId(event));
    task.done = event.target.checked;
    update();
  }
});

taskList.addEventListener("click", (event) => {
  if (event.target.classList.contains("delete")) {
    tasks = tasks.filter((t) => t.id !== getId(event));
    update();
  }
});

// double click on the text = start editing
taskList.addEventListener("dblclick", (event) => {
  if (event.target.classList.contains("task-text")) {
    editingId = getId(event);
    render();
  }
});

// ----- filter, clear, search, sort -----
filterBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentFilter = btn.dataset.filter;
    render();
  });
});

clearBtn.addEventListener("click", () => {
  if (confirm("Delete all completed tasks?")) {
    tasks = tasks.filter((t) => !t.done);
    update();
  }
});

searchInput.addEventListener("input", render);
sortSelect.addEventListener("change", render);


// ----- drag and drop -----
taskList.addEventListener("dragstart", (event) => {
  draggedId = getId(event);
});

taskList.addEventListener("dragover", (event) => {
  event.preventDefault(); // needed to allow dropping
});

taskList.addEventListener("drop", (event) => {
  event.preventDefault();
  const li = event.target.closest("li");

  if (!li || !li.dataset.id || draggedId === null) return;

  // find the old and new positions, then move the task
  const from = tasks.findIndex((t) => t.id === draggedId);
  const to = tasks.findIndex((t) => t.id === Number(li.dataset.id));

  if (from === -1 || to === -1 || from === to) {
    draggedId = null;
    return;
  }

  const moved = tasks.splice(from, 1)[0];
  tasks.splice(to, 0, moved);

  draggedId = null;
  sortSelect.value = "manual";
  update();
});


// ----- clock and greeting -----
const updateClock = () => {
  const now = new Date();
  const hour = now.getHours();
  clock.textContent = now.toLocaleTimeString();
  greeting.textContent = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
};
updateClock();
setInterval(updateClock, 1000);

// ----- quote of the day (API, with a backup if it fails) -----
async function loadQuote() {
  try {
    const res = await fetch("https://dummyjson.com/quotes/random");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    quote.textContent = `"${data.quote}" - ${data.author}`;
  } catch (error) {
    quote.textContent = '"Done is better than perfect."';
  }
}
loadQuote();
// ----- dark / light theme -----
if (localStorage.getItem("theme") === "dark") {
  document.body.classList.add("dark");
  themeBtn.textContent = "☀️";
}
themeBtn.addEventListener("click", () => {
  document.body.classList.toggle("dark");
  if (document.body.classList.contains("dark")) {
    localStorage.setItem("theme", "dark");
    themeBtn.textContent = "☀️";
  } else {
    localStorage.setItem("theme", "light");
    themeBtn.textContent = "🌙";
  }
});

render();