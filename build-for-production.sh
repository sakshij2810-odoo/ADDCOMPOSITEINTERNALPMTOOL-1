#!/bin/bash

# build-for-production.sh======> 

echo "🏗️  Building NOVE Platform for Production..."

# Save the root directory
ROOT_DIR=$(pwd)

# Build frontend
echo "📦 Building frontend..."
cd "$ROOT_DIR/ADDCOMP PM TOOL/Nove_Frontend" && npm run build:skip-ts

# Generate all Prisma clients with correct binaries
echo "🔧 Generating Prisma clients for all microservices..."

cd "$ROOT_DIR/ADDCOMP PM TOOL/Nove_Backend/microservices/auth-service" && npx prisma generate

cd "$ROOT_DIR/ADDCOMP PM TOOL/Nove_Backend/microservices/user-service" && npx prisma generate

cd "$ROOT_DIR/ADDCOMP PM TOOL/Nove_Backend/microservices/project-service" && npx prisma generate

cd "$ROOT_DIR/ADDCOMP PM TOOL/Nove_Backend/microservices/task-service" && npx prisma generate

cd "$ROOT_DIR/ADDCOMP PM TOOL/Nove_Backend/microservices/company-information-service" && npx prisma generate

# Return to root
cd "$ROOT_DIR"

echo "✅ Build complete!"
