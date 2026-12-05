#!/bin/bash
set -e

export HOME=/home/coin
export GOPATH=/home/coin/go
export GOCACHE=/home/coin/go/cache
export PATH=$PATH:/usr/local/go/bin

INSTALL_DIR="/app/legacycore"

echo "============================================================"
echo "  LegacyCore Agent (legacycoreaget)"
echo "============================================================"

# 1. Удаляем старую версию
if [ -d "$INSTALL_DIR" ]; then
    echo "📁 Removing old installation..."
    rm -rf "$INSTALL_DIR"
fi

# 2. Клонируем
echo "📦 Cloning repository..."
git clone https://github.com/legacybtc/legacycore.git "$INSTALL_DIR"

cd "$INSTALL_DIR"

# 3. Билдим
echo "🔨 Building legacycoreaget..."
CGO_ENABLED=0 go build -buildvcs=false -trimpath -ldflags "-s -w" -o legacycoreaget ./cmd/legacycoreaget/

# 4. Проверяем
if [ -f "legacycoreaget" ]; then
    echo ""
    echo "✅ Build successful!"
    echo "   legacycoreaget: $(pwd)/legacycoreaget"
    echo ""
    ls -la legacycoreaget
else
    echo "❌ Build failed"
    exit 1
fi

echo "============================================================"
echo "✅ Done"
