FROM python:3.11-slim

WORKDIR /app

# Copy project files
COPY . /app

# Install python dependencies (no external deps required for this app)
RUN pip --no-cache-dir install -r requirements.txt || true

# Expose the app port
EXPOSE 3000

# Start the Python backend
CMD ["python", "server.py"]
