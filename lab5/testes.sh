#!/bin/bash

# Cores para output
GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m'

API_URL="http://localhost:3004"
echo "=== A INICIAR TESTES DE INTEGRAÇÃO (TP5) ==="

# 1. Obter tokens
echo -e "\n[1] Login com credenciais válidas"
TOKEN_ADMIN=$(curl -s -X POST $API_URL/api/auth/login -H "Content-Type: application/json" -d '{"email":"ana@minhaempresa.pt","password":"password123"}' | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
TOKEN_USER=$(curl -s -X POST $API_URL/api/auth/login -H "Content-Type: application/json" -d '{"email":"bruno@minhaempresa.pt","password":"password123"}' | grep -o '"token":"[^"]*"' | cut -d'"' -f4)

if [ -n "$TOKEN_ADMIN" ] && [ -n "$TOKEN_USER" ]; then
    echo -e "${GREEN}PASS: Tokens obtidos com sucesso.${NC}"
else
    echo -e "${RED}FAIL: Não foi possível obter tokens.${NC}"
    exit 1
fi

# 2. Login inválido
echo -e "\n[2] Login com credenciais inválidas"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X POST $API_URL/api/auth/login -H "Content-Type: application/json" -d '{"email":"ana@minhaempresa.pt","password":"errada"}')
if [ "$STATUS" -eq 401 ]; then echo -e "${GREEN}PASS: 401 (Esperado)${NC}"; else echo -e "${RED}FAIL: Esperado 401, obtido $STATUS${NC}"; fi

# 3. Rota protegida sem credencial
echo -e "\n[3] Acesso a rota protegida sem credencial"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" $API_URL/api/tarefas)
if [ "$STATUS" -eq 401 ]; then echo -e "${GREEN}PASS: 401 (Esperado)${NC}"; else echo -e "${RED}FAIL: Esperado 401, obtido $STATUS${NC}"; fi

# 4. Operação administrativa por USER
echo -e "\n[4] USER a tentar aceder a rota de ADMIN"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X GET $API_URL/api/utilizadores -H "Authorization: Bearer $TOKEN_USER")
if [ "$STATUS" -eq 403 ]; then echo -e "${GREEN}PASS: 403 (Esperado)${NC}"; else echo -e "${RED}FAIL: Esperado 403, obtido $STATUS${NC}"; fi

# 5. IDOR (Aceder a recurso alheio)
echo -e "\n[5] IDOR - USER a tentar ler Tarefa de outro"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" $API_URL/api/tarefas/1 -H "Authorization: Bearer $TOKEN_USER")
if [ "$STATUS" -eq 404 ]; then echo -e "${GREEN}PASS: 404 (Esperado)${NC}"; else echo -e "${RED}FAIL: Esperado 404, obtido $STATUS${NC}"; fi

# 6. Mass Assignment (Injeção de id_utilizador)
echo -e "\n[6] Mass Assignment - Injeção de id_utilizador"
RES=$(curl -s -X POST $API_URL/api/tarefas -H "Authorization: Bearer $TOKEN_USER" -H "Content-Type: application/json" -d '{"titulo":"Hack","id_projecto":1,"id_utilizador":1}')
if echo "$RES" | grep -q '"id_utilizador":2'; then 
    echo -e "${GREEN}PASS: id_utilizador foi forçado para 2 (USER)${NC}"
else 
    echo -e "${RED}FAIL: O id_utilizador foi injetado. Response: $RES${NC}"
fi

echo -e "\n=== FIM DOS TESTES ==="