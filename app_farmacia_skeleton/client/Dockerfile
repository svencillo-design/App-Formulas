# Minimal Dockerfile for building a React Native web preview (not for device builds)
FROM node:18
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
CMD ["npm","start"]
