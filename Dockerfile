# ---- Stage 1: build the app (and run the test suite as a gate) ----
FROM node:22-alpine AS build
WORKDIR /app

# The official Node image already ships Yarn; install it only if it's missing
RUN command -v yarn >/dev/null 2>&1 || npm install -g yarn@1

# Install dependencies first so Docker can cache this layer
COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile

COPY . .
RUN yarn test && yarn build

# ---- Stage 2: serve the static build with Nginx ----
FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1/ >/dev/null || exit 1
