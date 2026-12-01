# 1. Chọn nền tảng Linux (Debian 12) đã cài sẵn Python 3.12 bản gọn nhẹ
FROM python:3.12-slim-bookworm

# Tránh hiện hộp thoại hỏi tương tác khi cài gói trên Linux
ENV DEBIAN_FRONTEND=noninteractive

# 2. Cài đặt công cụ nền, unixODBC và Microsoft ODBC Driver 17 cho Linux
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    gnupg2 \
    unixodbc \
    unixodbc-dev \
    libgssapi-krb5-2 \
    && curl -fsSL https://packages.microsoft.com/keys/microsoft.asc | gpg --dearmor -o /usr/share/keyrings/microsoft-prod.gpg \
    && curl -fsSL https://packages.microsoft.com/config/debian/12/prod.list > /etc/apt/sources.list.d/mssql-release.list \
    && apt-get update \
    && ACCEPT_EULA=Y apt-get install -y --no-install-recommends msodbcsql17 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# 4. Copy requirements.txt và cài thư viện TRƯỚC khi copy code (tận dụng bộ nhớ đệm cache của Docker)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# 5. Copy code Backend vào thư mục /app
COPY main.py .

# 6. Khai báo cổng mặc định FastAPI sẽ mở
EXPOSE 8000

# 7. Lệnh chạy server khi container khởi động (bắt buộc --host 0.0.0.0 để máy ngoài truy cập được)
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
