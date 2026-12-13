// Connects the StudyFlow front-end to the C++ data structures (scheduler.cpp)
(async function () {
    const bytes = Uint8Array.from(atob(SCHEDULER_WASM), c => c.charCodeAt(0));
    const { instance } = await WebAssembly.instantiate(bytes);
    const cpp = instance.exports;

    const toNumber = (date, fallback) =>
        date ? Number(date.replaceAll("-", "")) : fallback;

    // ---------- Priority Queue page uses the C++ Heap ----------
    renderPriorityQueue = function () {
        const list = document.getElementById("priority-queue-list");
        if (!list) return;

        const pending = tasks.filter(t => !t.completed);
        cpp.pqClear();
        pending.forEach((t, i) => cpp.pqPush(
            i, getPriorityRank(t.priority),
            toNumber(getTaskDate(t), 99999999), isOverdue(t) ? 1 : 0));

        const ordered = [];
        for (let i = cpp.pqPop(); i !== -1; i = cpp.pqPop()) ordered.push(pending[i]);

        if (ordered.length === 0) {
            list.innerHTML = `<p class="queue-empty">No pending tasks. You're all caught up!</p>`;
            return;
        }

        list.innerHTML = ordered.map((t, n) => `
            <div class="queue-item">
                <div class="queue-number">${n + 1}</div>
                <div class="queue-task-info">
                    <h3>${escapeHTML(t.title)}</h3>
                    <div class="queue-task-meta">
                        <span class="priority-badge ${escapeHTML(t.priority)}">${escapeHTML(t.priority)}</span>
                        <span class="queue-date">${formatDate(getTaskDate(t))}</span>
                        ${isOverdue(t) ? `<span class="overdue-label">OVERDUE</span>` : ""}
                    </div>
                </div>
            </div>`).join("");
    };

    // ---------- Deadline Alerts are ordered by the C++ Binary Search Tree ----------
    const originalAlerts = renderDeadlineAlerts;
    renderDeadlineAlerts = function () {
        const saved = tasks;
        cpp.treeClear();
        saved.forEach((t, i) => cpp.treeInsert(toNumber(getTaskDate(t), 99999999), i));
        cpp.treeBuild();
        tasks = saved.map((_, i) => saved[cpp.treeGet(i)]).filter(Boolean);
        originalAlerts();
        tasks = saved;
    };

    // ---------- Undo Delete uses the C++ Stack ----------
    const deleted = [];
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "↩ Undo Delete";
    button.disabled = true;
    document.querySelector(".task-tools").appendChild(button);

    // Runs before script.js deletes the task
    document.addEventListener("click", event => {
        const del = event.target.closest('button[data-action="delete"]');
        if (!del) return;
        const task = tasks.find(t => String(t.id) === del.dataset.id);
        if (!task || cpp.stackSize() >= 1000) return;
        deleted.push(task);
        cpp.stackPushId(deleted.length - 1);
        button.disabled = false;
    }, true);

    button.addEventListener("click", () => {
        const id = cpp.stackPopId();
        if (id === -1) return;
        tasks.push(deleted[id]);
        button.disabled = cpp.stackSize() === 0;
        saveTasks();
        renderTasks();
    });

    renderTasks();
    console.log("C++ data structures loaded");
})();
