
# syntax=docker/dockerfile:1.7

FROM python:3.14-slim

WORKDIR /app

COPY requirements-docker.txt .

# Install CPU-only PyTorch
RUN --mount=type=cache,target=/root/.cache/pip \
    pip install --retries 10 --timeout 1000 \
    torch==2.15.0 --index-url https://download.pytorch.org/whl/cpu

# Install pinned dependencies without replacing CPU-only PyTorch
RUN --mount=type=cache,target=/root/.cache/pip \
    pip install --retries 10 --timeout 1000 \
    --no-deps -r requirements-docker.txt

COPY . .

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
