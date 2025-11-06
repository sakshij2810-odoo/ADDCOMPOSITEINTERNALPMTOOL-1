#!/bin/bash

# build-for-production.sh ======================>
# Simplified build script for unified backend architecture

echo "🏗️  Building NOVE Platform for Production..."

# Save the root directory
ROOT_DIR=$(pwd)

# Build frontend
echo "📦 Building frontend..."
cd "$ROOT_DIR/ADDCOMP PM TOOL/Nove_Frontend" && npm run build:skip-ts

# Note: Unified backend uses pg Pool (raw SQL), not Prisma
# No Prisma client generation needed

# Return to root
cd "$ROOT_DIR"

echo "✅ Build complete!"
echo "ℹ️  Backend uses pg Pool for database access (no Prisma)"
