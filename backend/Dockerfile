FROM python:3.11-slim-bookworm AS builder
WORKDIR /build
COPY requirements.txt .
RUN pip wheel --no-cache-dir --wheel-dir /wheels -r requirements.txt

FROM python:3.11-slim-bookworm
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    HOME=/tmp \
    CHROME_BIN=/usr/bin/chromium \
    CHROMEDRIVER_PATH=/usr/bin/chromedriver \
    XDG_CONFIG_HOME=/tmp \
    XDG_CACHE_HOME=/tmp

# Debian ships Chromium and its driver as a matched pair.
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates chromium chromium-driver fonts-liberation tzdata \
    && rm -rf /var/lib/apt/lists/* \
    && test -x "$CHROME_BIN" && test -x "$CHROMEDRIVER_PATH"

WORKDIR /app
COPY --from=builder /wheels /wheels
COPY requirements.txt .
RUN pip install --no-cache-dir --no-index --find-links=/wheels -r requirements.txt && rm -rf /wheels
COPY . .
USER 10001:10001
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
