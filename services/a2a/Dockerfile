FROM python:3.13-slim
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY src ./src
# Run as an unprivileged user.
RUN useradd --create-home --uid 10001 --shell /usr/sbin/nologin atlas
USER atlas

EXPOSE 8002
CMD ["uvicorn", "src.server:app", "--host", "0.0.0.0", "--port", "8002"]
