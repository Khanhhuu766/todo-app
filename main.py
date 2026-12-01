import os
import time
from contextlib import asynccontextmanager
from datetime import datetime
from typing import Optional
import pyodbc
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel


# Cấu hình kết nối SQL Server qua biến môi trường
DB_DRIVER = os.getenv("DB_DRIVER", "ODBC Driver 17 for SQL Server")
DB_SERVER = os.getenv("DB_SERVER", r"KHANHTK\SQLEXPRESS")
DB_NAME = os.getenv("DB_NAME", "TodoAppDB")
DB_USER = os.getenv("DB_USER")
DB_PASSWORD = os.getenv("DB_PASSWORD")

def build_conn_str(database: str) -> str:
    if DB_USER and DB_PASSWORD:
        return (
            f"DRIVER={{{DB_DRIVER}}};"
            f"SERVER={DB_SERVER};"
            f"DATABASE={database};"
            f"UID={DB_USER};"
            f"PWD={DB_PASSWORD};"
            "TrustServerCertificate=yes;"
        )
    return (
        f"DRIVER={{{DB_DRIVER}}};"
        f"SERVER={DB_SERVER};"
        f"DATABASE={database};"
        "Trusted_Connection=yes;"
    )

CONN_STR = build_conn_str(DB_NAME)

def get_connection():
    return pyodbc.connect(CONN_STR)

# Tự động chờ SQL Server khởi động xong và tạo DB + Bảng nếu chưa có
def init_db():
    for attempt in range(1, 16):
        try:
            # 1. Kết nối vào master với autocommit=True để tạo Database
            with pyodbc.connect(build_conn_str("master"), autocommit=True) as conn:
                cursor = conn.cursor()
                cursor.execute(
                    f"IF DB_ID('{DB_NAME}') IS NULL CREATE DATABASE [{DB_NAME}]"
                )

            # 2. Kết nối vào TodoAppDB để tạo bảng Todos nếu chưa có
            with pyodbc.connect(CONN_STR, autocommit=True) as conn:
                cursor = conn.cursor()
                cursor.execute("""
                    IF OBJECT_ID('Todos', 'U') IS NULL
                    CREATE TABLE Todos (
                        id INT IDENTITY(1,1) PRIMARY KEY,
                        title NVARCHAR(255) NOT NULL,
                        deadline DATETIME2 NULL,
                        completed BIT NOT NULL DEFAULT 0
                    )
                """)
            print("Khởi tạo Database thành công!")
            return
        except pyodbc.Error as err:
            print(f"Đang chờ SQL Server sẵn sàng ({attempt}/15)...")
            time.sleep(2)

    raise RuntimeError("Không thể kết nối tới SQL Server sau 30 giây")

# Lifespan chạy init_db() một lần duy nhất trước khi FastAPI nhận request
@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield

app = FastAPI(lifespan=lifespan)

# 1. Bật CORS để trang HTML gọi được API của FastAPI
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

def row_to_todo(row):
    return {
        "id": row.id,
        "title": row.title,
        # Chuyển datetime của SQL sang dạng "YYYY-MM-DDTHH:MM" khớp với input datetime-local
        "deadline": row.deadline.strftime("%Y-%m-%dT%H:%M") if row.deadline else "",
        "completed": bool(row.completed),
    }

# 3. Định nghĩa khuôn dữ liệu Frontend gửi lên
class TodoCreate(BaseModel):
    title: str
    deadline: Optional[str] = ""

class TodoUpdate(BaseModel):
    title: str
    deadline: Optional[str] = "" 
    completed: bool

def parse_deadline(deadline_str: Optional[str]) -> Optional[datetime]:
    if not deadline_str:
        return None
    try:
        return datetime.fromisoformat(deadline_str)
    except ValueError:
        raise HTTPException(status_code=400, detail="Định dạng deadline không hợp lệ")

# 4. Các API CRUD
# Lấy toàn bộ danh sách công việc
@app.get("/todos")
def get_todos():
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT id, title, deadline, completed
            FROM Todos
            ORDER BY CASE WHEN deadline IS NULL THEN 1 ELSE 0 END, deadline ASC
        """)
        rows = cursor.fetchall()
        return [row_to_todo(row) for row in rows]

# Thêm công việc mới
@app.post("/todos")
def create_todo(todo: TodoCreate):
    # Chuyển chuỗi deadline sang đối tượng datetime (hoặc None nếu rỗng)
    deadline_val = parse_deadline(todo.deadline)
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO Todos (title, deadline) OUTPUT INSERTED.id VALUES (?, ?)",
            todo.title,
            deadline_val,
        )
        new_id = cursor.fetchone()[0]
        conn.commit()
    return {
        "id": new_id,
        "title": todo.title,
        "deadline": todo.deadline or "",
        "completed": False,
    }

# Cập nhật công việc (sửa tên, sửa deadline, hoặc tick hoàn thành)
@app.put("/todos/{todo_id}")
def update_todo(todo_id: int, todo: TodoUpdate):
    deadline_val = parse_deadline(todo.deadline)
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "UPDATE Todos SET title = ?, deadline = ?, completed = ? WHERE id = ?",
            todo.title,
            deadline_val,
            1 if todo.completed else 0,
            todo_id,
        )
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Không tìm thấy công việc")
        conn.commit()
    return {
        "id": todo_id,
        "title": todo.title,
        "deadline": todo.deadline or "",
        "completed": todo.completed,
    }

# Xóa công việc
@app.delete("/todos/{todo_id}")
def delete_todo(todo_id: int):
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM Todos WHERE id = ?", todo_id)
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Không tìm thấy công việc")
        conn.commit()
    return {"message": "Đã xóa thành công"}