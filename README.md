# Todo & Schedule App

Ứng dụng quản lý công việc và lịch trình cá nhân kết hợp **Frontend (Bootstrap 5 + FullCalendar)**, **Backend (FastAPI)**, **Database (SQL Server)** và đóng gói hoàn chỉnh bằng **Docker Compose**.

## Tính năng chính

- **Quản lý công việc (CRUD):** Thêm, sửa trực tiếp trên dòng (cả tên và thời hạn), xóa và đánh dấu hoàn thành công việc.
- **Sắp xếp & cảnh báo hạn:** Tự động sắp xếp công việc theo deadline từ gần nhất đến xa nhất (việc chưa đặt deadline xếp cuối) và tô đỏ các công việc quá hạn.
- **Lịch trực quan (FullCalendar):** Đồng bộ thời gian thực giữa danh sách bên trái và lịch bên phải với 2 chế độ **Tháng** và **Danh sách**, hiển thị thông tin chi tiết khi rê chuột (Bootstrap Tooltip).
- **Tự động khởi tạo Database:** Khi chạy Backend, ứng dụng tự kiểm tra và tạo database `TodoAppDB` cùng bảng `Todos` nếu chưa tồn tại.

## Công nghệ sử dụng

- **Frontend:** HTML5, Bootstrap 5.3, Bootstrap Icons, FullCalendar v6, Vanilla JavaScript (`fetch` API)
- **Backend:** Python 3.12, FastAPI, Uvicorn, Pydantic, `pyodbc`
- **Database:** Microsoft SQL Server 2022 (`ODBC Driver 17 for SQL Server`)
- **Containerization:** Docker, Docker Compose, Nginx (`nginx:alpine`)

## Cấu trúc thư mục

```text
todo-app/
├── index.html              # Giao diện chính (Responsive 2 cột)
├── app.js                  # Logic DOM, gọi REST API và đồng bộ FullCalendar
├── main.py                 # Backend FastAPI + tự động khởi tạo DB & CRUD API
├── requirements.txt        # Danh sách thư viện Python
├── Dockerfile              # Đóng gói Backend FastAPI + ODBC Driver 17
├── docker-compose.yml      # Chạy đồng thời db (SQL Server), backend và frontend (Nginx)
├── .env.example            # Mẫu biến môi trường
└── SQL/
    └── create_db_tables.sql
```

## Hướng dẫn chạy bằng Docker Compose (Khuyên dùng)

Yêu cầu máy đã cài **Docker Desktop**.

1. Tạo file `.env` từ file mẫu:
   ```powershell
   copy .env.example .env
   ```
   *(Có thể mở `.env` để đổi giá trị `DB_PASSWORD` nếu muốn; mật khẩu SQL Server cần tối thiểu 8 ký tự gồm chữ hoa, chữ thường, số và ký tự đặc biệt).*

2. Khởi chạy toàn bộ hệ thống (`db` + `backend` + `frontend`):
   ```powershell
   docker compose up --build -d
   ```

3. Truy cập ứng dụng:
   - **Giao diện Web:** http://localhost:8080
   - **Tài liệu & Test API (Swagger UI):** http://localhost:8000/docs

4. Dừng hệ thống (dữ liệu vẫn được giữ lại trong Docker Volume `mssql_data`):
   ```powershell
   docker compose down
   ```

## Chạy cục bộ không qua Docker (Local Development)

1. Tạo và kích hoạt môi trường ảo Python, sau đó cài thư viện:
   ```powershell
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   ```
2. Chạy SQL Server cục bộ (mặc định `KHANHTK\SQLEXPRESS`, Windows Authentication) hoặc thiết lập biến môi trường `DB_SERVER`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`.
3. Khởi động Backend:
   ```powershell
   uvicorn main:app --reload
   ```
4. Mở `index.html` trên trình duyệt (hoặc qua Live Server).
