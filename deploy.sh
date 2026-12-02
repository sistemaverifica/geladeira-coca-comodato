#!/bin/bash
# Deploy Geladeira Coca-Cola Comodato — GitHub + Vercel

set -e

REPO_NAME="geladeira-coca-comodato"

echo "=== 1. GitHub CLI ==="
gh auth login

echo "=== 2. Criar repositório no GitHub ==="
gh repo create "$REPO_NAME" --public --source=. --remote origin --push

echo "=== 3. Vercel CLI ==="
vercel login

echo "=== 4. Deploy na Vercel ==="
vercel --prod

echo "=== Deploy concluído ==="
