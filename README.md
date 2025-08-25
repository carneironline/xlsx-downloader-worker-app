# POC: Geração e Download de Planilhas XLSX no Frontend

![React](https://img.shields.io/badge/React-19-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue)
![Vite](https://img.shields.io/badge/Vite-7.1-green)
![XLSX](https://img.shields.io/badge/XLSX.js-0.18-orange)

## 🎯 Objetivo

Esta é uma **Prova de Conceito (POC)** que demonstra como gerar e fazer download de planilhas Excel (.xlsx) diretamente no frontend, sem necessidade de processamento no backend. O projeto utiliza Web Workers para manter a interface responsiva durante a geração de arquivos grandes.

## ✨ Características Principais

-   **🚀 Processamento Frontend**: Geração completa de XLSX no navegador
-   **⚡ Web Workers**: Processamento em background sem travar a UI
-   **📊 Template Base**: Utiliza arquivo Excel como template
-   **📈 Progresso em Tempo Real**: Barra de progresso com status detalhado
-   **💾 Grande Volume**: Suporta até 100k+ registros com processamento em lotes
-   **🧠 Gestão de Memória**: Otimização para não sobrecarregar o navegador

## 🛠 Tecnologias

-   **React 19** + **TypeScript**: Interface moderna e tipada
-   **Vite**: Build tool rápido e moderno
-   **XLSX.js**: Biblioteca para manipulação de arquivos Excel
-   **Web Workers**: Processamento paralelo
-   **Zod**: Validação de tipos em runtime

## 📁 Estrutura do Projeto

```text
src/
├── App.tsx                    # Componente principal
├── components/
│   └── ExportXlsx.tsx        # Interface de exportação
├── workers/
│   └── xlsx.worker.ts        # Worker para processamento XLSX
├── types/
│   └── worker.d.ts           # Tipos TypeScript para Worker
└── assets/
    └── template.xlsx         # Template Excel base
```

## 🚀 Como Executar

### Pré-requisitos

-   Node.js 18+
-   pnpm (recomendado) ou npm

### Instalação

```bash
# Instalar dependências
pnpm install

# ou com npm
npm install
```

### Desenvolvimento

```bash
# Iniciar servidor de desenvolvimento
pnpm dev

# ou com npm
npm run dev
```

Acesse: `http://localhost:5173`

### Build para Produção

```bash
# Gerar build otimizado
pnpm build

# Visualizar build localmente
pnpm preview
```

## 🎮 Como Usar

1. **Acesse a aplicação** no navegador
2. **Clique em "Gerar planilha a partir do template"**
3. **Acompanhe o progresso** através da barra de status
4. **Faça o download** quando a geração estiver completa

### Dados Simulados

A POC gera dados fictícios com as seguintes características:

-   **100.000 registros** (configurável)
-   **Processamento em lotes** de 2.000 registros
-   **Dados incluem**: ID, Nome, Email, Status, Valor
-   **Latência simulada** de 200ms por lote (simula API real)

## 🏗 Arquitetura da Solução

### 1. Fluxo Principal

```mermaid
graph TD
    A[Usuário clica botão] --> B[Criar Web Worker]
    B --> C[Carregar template.xlsx]
    C --> D[Buscar dados paginados]
    D --> E[Escrever na planilha]
    E --> F[Gerar ArrayBuffer]
    F --> G[Criar Blob + URL]
    G --> H[Download automático]
```

### 2. Web Worker

O processamento ocorre em um Web Worker separado para:

-   **Não bloquear a UI** durante a geração
-   **Processar grandes volumes** de dados
-   **Gerenciar memória** eficientemente
-   **Fornecer feedback** de progresso em tempo real

### 3. Estágios de Processamento

| Estágio            | Descrição                 | Tempo Estimado        |
| ------------------ | ------------------------- | --------------------- |
| `loading-template` | Carrega template Excel    | ~100ms                |
| `fetching-data`    | Busca dados paginados     | ~10s (100k registros) |
| `writing-rows`     | Escreve dados na planilha | ~15s                  |
| `finalizing`       | Gera arquivo final        | ~2s                   |

> 📖 **Documentação Completa**: Para entender em detalhes cada etapa do processo de geração, consulte o arquivo [`FLUXO_DOWNLOAD_XLSX.md`](./FLUXO_DOWNLOAD_XLSX.md) que contém a documentação técnica completa com todos os passos, arquitetura interna e fluxo de dados.

## ⚙️ Configurações

### Parâmetros Ajustáveis

No arquivo `src/components/ExportXlsx.tsx`:

```typescript
const total = 100000; // Total de registros
const pageSize = 2000; // Registros por lote
```

### Mapeamento de Colunas

No arquivo `src/workers/xlsx.worker.ts`:

```typescript
const columnMap = [
    { key: 'id', col: 'A', header: 'ID' },
    { key: 'nome', col: 'B', header: 'Nome' },
    { key: 'email', col: 'C', header: 'Email' },
    { key: 'status', col: 'D', header: 'Status' },
    { key: 'valor', col: 'E', header: 'Valor' },
];
```

## 🔧 Personalização

### Substituir Template

1. Substitua o arquivo `src/assets/template.xlsx`
2. Ajuste o mapeamento de colunas no worker
3. Modifique os tipos de dados conforme necessário

### Integrar API Real

Substitua a função `fetchBackendPage()` no worker:

```typescript
async function fetchBackendPage(page: number, pageSize: number) {
    const response = await fetch(`/api/data?page=${page}&size=${pageSize}`);
    return response.json();
}
```

## 📊 Performance

### Benchmarks (100k registros)

-   **Tempo total**: ~27 segundos
-   **Tamanho do arquivo**: ~8MB
-   **Memória utilizada**: ~50MB pico
-   **CPU**: Não bloqueia UI principal

### Otimizações Implementadas

-   **Processamento em lotes**: Evita sobrecarga de memória
-   **Transferable Objects**: Move ArrayBuffer sem cópia
-   **Limpeza automática**: Remove referências e URLs temporárias
-   **Terminação do Worker**: Libera recursos após uso

## 🚨 Limitações Conhecidas

-   **Limite do navegador**: ~1GB de RAM para o arquivo
-   **Tempo de processamento**: Proporcional ao volume de dados
-   **Compatibilidade**: Requer navegadores modernos (ES2020+)
-   **Mobile**: Performance reduzida em dispositivos móveis

## 🔗 Recursos Adicionais

-   **📋 Fluxo Detalhado**: Ver `FLUXO_DOWNLOAD_XLSX.md` para documentação completa do processo passo a passo
-   **XLSX.js**: [Documentação oficial](https://docs.sheetjs.com/)
-   **Web Workers**: [MDN Web Workers API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API)

## 📝 Próximos Passos

Para evoluir esta POC:

1. **Implementar upload** de templates personalizados
2. **Adicionar validação** de dados mais robusta
3. **Otimizar performance** para volumes maiores
4. **Implementar cache** de templates
5. **Adicionar testes** unitários e de integração

## 🤝 Contribuição

Esta é uma POC para demonstração. Para implementação em produção, considere:

-   Validação robusta de dados
-   Tratamento de erros mais abrangente
-   Testes automatizados
-   Monitoramento de performance
-   Fallbacks para navegadores antigos

---

**💡 Tip**: Após fazer download, recarregue a página para liberar completamente a memória utilizada.
