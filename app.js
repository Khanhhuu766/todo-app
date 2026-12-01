const todoForm = document.querySelector("#todo-form");
const todoInput = document.querySelector("#todo-input");
const todoList = document.querySelector("#todo-list");
const todoDeadline = document.querySelector("#todo-deadline");
const calendarE1 = document.querySelector("#calendar");

const API_URL = "http://127.0.0.1:8000/todos";
let todos = [];

// Lấy toàn bộ công việc từ SQL Server qua FastAPI
async function loadTodos() {
    try {
        const res = await fetch(API_URL);
        todos = await res.json();
        renderTodos();
    } catch (err) {
        console.error("Không kết nối được server:", err);
    }
}

function renderTodos() {
    todoList.innerHTML = "";
    todos.sort((a, b) => {
        if (!a.deadline && !b.deadline) return 0;
        if (!a.deadline) return 1;
        if (!b.deadline) return -1;

        // So sánh 2 mốc thời gian: số âm nghĩa là a gần hơn b -> a đứng trước
        return new Date(a.deadline) - new Date(b.deadline);
    });
    todos.forEach((todo) => {
        const li = document.createElement("li");
        li.className = "list-group-item d-flex justify-content-between align-items-center";

        // Tạo cụm bên trái (checkbox + tên công việc)
        const leftDiv = document.createElement("div");
        leftDiv.className = "d-flex align-items-center flex-grow-1 me-2";
        
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.className = "form-check-input me-2 flex-shrink-0";
        checkbox.checked = todo.completed;

        checkbox.addEventListener("change", async () => {
            const updated = {
                title: todo.title,
                deadline: todo.deadline,
                completed: checkbox.checked
            };

            await fetch(`${API_URL}/${todo.id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(updated)
            });
            todo.completed = checkbox.checked;
            renderTodos();
        });


        const contentDiv = document.createElement("div");
        contentDiv.className = "flex-grow-1";
        const span = document.createElement("span");
        span.textContent = todo.title;
        if (todo.completed) {
            span.className = "text-decoration-line-through text-muted";
        }
        contentDiv.appendChild(span);

        if (todo.deadline) {
            const deadlineE1 = document.createElement("div");
            const isOverdue = !todo.completed && new Date(todo.deadline) < new Date();

            deadlineE1.className = isOverdue ? "small text-danger fw-semibold" : "small text-muted";

            const formattedDate = new Date(todo.deadline).toLocaleString("vi-VN", {
                dateStyle: "short",
                timeStyle: "short"
            });

            deadlineE1.innerHTML = `<i class="bi bi-clock me-1"></i>${formattedDate}`;
            contentDiv.appendChild(deadlineE1);
        }

        leftDiv.appendChild(checkbox);
        leftDiv.appendChild(contentDiv);
        li.appendChild(leftDiv);

        // Tạo cụm bên phải (nút Sửa + nút Xóa)
        const rightDiv = document.createElement("div");
        rightDiv.className = "flex-shrink-0 ms-2";
        
        const buttonSua = document.createElement("button");
        buttonSua.type = "button";
        buttonSua.className = "btn btn-sm btn-outline-warning me-1";
        buttonSua.title = "Sửa";
        buttonSua.innerHTML = '<i class="bi bi-pencil"></i>';

        buttonSua.addEventListener("click", () => {
            if (!contentDiv.contains(span)) return;

            // 1. Tạo ô nhập tên công việc
            const editInput = document.createElement("input");
            editInput.type = "text";
            editInput.className = "form-control form-control-sm mb-1";
            editInput.value = todo.title;

            // 2. Tạo hàng chứa ô sửa deadline + nút Lưu + nút Hủy
            const editControls = document.createElement("div");
            editControls.className = "d-flex gap-1";

            const editDeadline = document.createElement("input");
            editDeadline.type = "datetime-local";
            editDeadline.className = "form-control form-control-sm";
            editDeadline.value = todo.deadline || "";

            const btnSave = document.createElement("button");
            btnSave.type = "button";
            btnSave.className = "btn btn-sm btn-success";
            btnSave.title = "Lưu";
            btnSave.innerHTML = '<i class="bi bi-check-lg"></i>';

            const btnCancel = document.createElement("button");
            btnCancel.type = "button";
            btnCancel.className = "btn btn-sm btn-secondary";
            btnCancel.title = "Hủy";
            btnCancel.innerHTML = '<i class="bi bi-x-lg"></i>';
            
            // 3. Hàm lưu cả tên và deadline mới
            const saveEdit = async () => {
                const newTitle = editInput.value.trim();
                if (newTitle !== "") {
                    const updated = {
                        title: newTitle,
                        deadline: editDeadline.value,
                        completed: todo.completed
                    };
                    await fetch(`${API_URL}/${todo.id}`, {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify(updated)
                    });
                    todo.title = newTitle;
                    todo.deadline = editDeadline.value;
                }
                renderTodos();
            };

            // 4. Gắn sự kiện cho nút Lưu, nút Hủy và phím Enter/Esc
            btnSave.addEventListener("click", saveEdit);
            btnCancel.addEventListener("click", renderTodos);
            
            const handleKeydown = (e) => {
                if (e.key === "Enter") saveEdit();
                else if (e.key === "Escape") renderTodos();
            };

            editInput.addEventListener("keydown", handleKeydown);
            editDeadline.addEventListener("keydown", handleKeydown);

            // 5. Thay giao diện contentDiv thành form sửa
            editControls.appendChild(editDeadline);
            editControls.appendChild(btnSave);
            editControls.appendChild(btnCancel);

            contentDiv.innerHTML = "";
            contentDiv.appendChild(editInput);
            contentDiv.appendChild(editControls);

            editInput.focus();
            editInput.select();
        });

        const buttonXoa = document.createElement("button");
        buttonXoa.type = "button";
        buttonXoa.className = "btn btn-sm btn-outline-danger";
        buttonXoa.title = "Xóa";
        buttonXoa.innerHTML = '<i class="bi bi-trash"></i>';

        buttonXoa.addEventListener("click", async () => {
            await fetch(`${API_URL}/${todo.id}`, {
                method: "DELETE"
            });
            todos = todos.filter((item) => item.id !== todo.id);
            renderTodos();
        });

        rightDiv.appendChild(buttonSua);
        rightDiv.appendChild(buttonXoa);
        li.appendChild(rightDiv);

        todoList.appendChild(li);
    
    });
    renderCalendar();
}

todoForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = todoInput.value.trim();
    const deadline = todoDeadline.value;
    if (title === "") return;

    const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, deadline })
    });
    const newTodo = await res.json();

    todos.push(newTodo);
    renderTodos();
    todoInput.value = "";
    todoDeadline.value = "";
});

function getCalendarEvents() {
    return todos
        .filter((todo) => todo.deadline)
        .map((todo) => {
            const isOverdue = !todo.completed && new Date(todo.deadline) < new Date();
            let color = "#0d6efd";
            if (todo.completed) color = "#6c757d";
            else if (isOverdue) color = "#dc3545";

            return {
                id: String(todo.id),
                title: todo.title,
                start: todo.deadline,
                color: color
            };
        });
}

const calendar = new FullCalendar.Calendar(calendarE1, {
    initialView: "dayGridMonth",
    locale: "vi",
    height: 600,
    dayMaxEvents: true,
    headerToolbar: {
        left: "prev,next today",
        center: "title",
        right: "dayGridMonth,listYear"
    },
    buttonText: {
        today: "Hôm nay",
        month: "Tháng",
        list: "Danh sách"
    },
    // eventDidMount: (info) => {
    //     const deadlineText = info.event.start.toLocaleString("vi-VN", {
    //         dateStyle: "short",
    //         timeStyle: "short"
    //     });
    //     info.el.title = `${info.event.title}\nHạn: ${deadlineText}`;
    // }
    eventDidMount: (info) => {
        const deadlineText = info.event.start.toLocaleString("vi-VN", {
            dateStyle: "short",
            timeStyle: "short"
        });
        new bootstrap.Tooltip(info.el, {
            title: `${info.event.title} (Hạn: ${deadlineText})`,
            placement: "top",
            trigger: "hover",
            container: "body"
        });
    }
});

calendar.render();
function renderCalendar() {
    document.querySelectorAll(".tooltip").forEach((el) => el.remove());
    calendar.removeAllEvents();
    calendar.addEventSource(getCalendarEvents());
}

loadTodos();