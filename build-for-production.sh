#!/bin/bash

echo "🏗️  Building NOVE Platform for Production..."

# Build frontend
echo "📦 Building frontend..."
cd "ADDCOMP PM TOOL/Nove_Frontend" && npm run build:skip-ts
cd ../..

# Generate all Prisma clients with correct binaries
echo "🔧 Generating Prisma clients for all microservices..."

cd "ADDCOMP PM TOOL/Nove_Backend/microservices/auth-service" && npx prisma generate && cd ../../../../..

cd "ADDCOMP PM TOOL/Nove_Backend/microservices/user-service" && npx prisma generate && cd ../../../../..

cd "ADDCOMP PM TOOL/Nove_Backend/microservices/project-service" && npx prisma generate && cd ../../../../..

cd "ADDCOMP PM TOOL/Nove_Backend/microservices/task-service" && npx prisma generate && cd ../../../../..

cd "ADDCOMP PM TOOL/Nove_Backend/microservices/company-information-service" && npx prisma generate && cd ../../../../..

echo "✅ Build complete!"
