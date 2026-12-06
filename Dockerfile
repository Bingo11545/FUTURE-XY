# syntax=docker/dockerfile:1
FROM node:20-alpine AS deps
WORKDIR /app

# Install dependencies first for better layer caching.
COPY package.json package-lock.json ./
COPY shared/package.json ./shared/
COPY backend/package.json ./backend/
COPY client/package.json ./client/
COPY admin/package.json ./admin/
RUN npm ci --omit=dev

FROM node:20-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production

# Copy installed node_modules and source.
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Drop anything that should never ship.
RUN rm -rf client/dist admin/dist .git

EXPOSE 5000
# AletCloud injects PORT; default to 5000 for local parity.
ENV PORT=5000
CMD ["npm", "run", "start", "-w", "backend"]
