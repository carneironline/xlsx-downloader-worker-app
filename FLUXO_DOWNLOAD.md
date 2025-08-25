# Fluxo de Geração e Download de XLSX

Este documento descreve o passo a passo completo do processo de geração e download de arquivos XLSX neste projeto.

## Visão Geral

O projeto é uma aplicação React que gera arquivos Excel (.xlsx) a partir de um template, utilizando Web Workers para processamento em background e não bloquear a interface do usuário.

## Tecnologias Utilizadas

-   **React 19** + **TypeScript**: Interface do usuário
-   **Vite**: Build tool e desenvolvimento
-   **XLSX.js**: Manipulação de arquivos Excel
-   **Web Workers**: Processamento em background
-   **Zod**: Validação de tipos (dependência)

## Estrutura do Projeto

```text
src/
├── App.tsx                    # Componente principal
├── components/
│   └── ExportXlsx.tsx        # Interface de exportação
├── workers/
│   └── xlsx.worker.ts        # Worker para processamento
├── types/
│   └── worker.d.ts           # Tipos TypeScript
└── assets/
    └── template.xlsx         # Template base
```

## Fluxo Detalhado

### 1. Inicialização da Aplicação

-   O usuário acessa a aplicação via `App.tsx`
-   O componente `ExportXlsx` é renderizado com:
    -   Botão para iniciar exportação
    -   Barra de progresso
    -   Indicadores de status
    -   Link de download (quando concluído)

### 2. Início da Exportação

Quando o usuário clica em "Gerar planilha a partir do template":

1. **Limpeza do Estado**: Reset de variáveis de progresso e URLs anteriores
2. **Instanciação do Worker**: Novo Web Worker é criado com `xlsx.worker.ts`
3. **Configuração de Parâmetros**:
    - `total`: 100.000 registros (simulado)
    - `pageSize`: 2.000 registros por lote
4. **Envio do Comando**: Worker recebe comando `generate` via `postMessage`

### 3. Processamento no Web Worker

#### 3.1 Carregamento do Template

-   **Status**: "Carregando template"
-   **Ação**: Fetch do arquivo `template.xlsx` dos assets
-   **Resultado**: Workbook carregado via `XLSX.read()`

#### 3.2 Preparação da Planilha

-   **Seleção**: Primeira aba do template
-   **Validação**: Verifica estrutura existente
-   **Configuração**: Define mapeamento de colunas:
    ```typescript
    { key: 'id', col: 'A', header: 'ID' }
    { key: 'nome', col: 'B', header: 'Nome' }
    { key: 'email', col: 'C', header: 'Email' }
    { key: 'status', col: 'D', header: 'Status' }
    { key: 'valor', col: 'E', header: 'Valor' }
    ```

#### 3.3 Busca de Dados (Paginada)

-   **Status**: "Buscando dados"
-   **Processo**: Loop através de páginas (100k ÷ 2k = 50 páginas)
-   **Backend Simulado**: Função `fetchBackendPage()` gera dados fake:
    -   ID sequencial
    -   Nome: "Usuário {id}"
    -   Email: "user{id}@exemplo.com"
    -   Status: aleatório entre 'ativo', 'inativo', 'pendente'
    -   Valor: número aleatório até 10.000
-   **Latência**: 200ms por página (simula API real)

#### 3.4 Escrita dos Dados

-   **Status**: "Gravando linhas"
-   **Processo**: Para cada item de cada página:
    1. Define endereço da célula (ex: A2, B2, C2...)
    2. Determina tipo da célula ('s' para string, 'n' para número)
    3. Escreve valor na worksheet
    4. Incrementa índice da linha
-   **Progresso**: Atualizado a cada página processada

#### 3.5 Finalização

-   **Status**: "Finalizando arquivo"
-   **Ações**:
    1. Atualiza range da planilha (`!ref`)
    2. Gera ArrayBuffer via `XLSX.write()`
    3. Envia resultado como transferable object

### 4. Recepção na Interface

#### 4.1 Tratamento de Mensagens

O componente React escuta mensagens do Worker:

-   **Progress**: Atualiza barra de progresso e status
-   **Done**: Processa arquivo final
-   **Error**: Exibe mensagens de erro

#### 4.2 Criação do Download

Quando recebe evento `done`:

1. **Criação do Blob**: ArrayBuffer → Blob com MIME type correto
2. **URL temporária**: `URL.createObjectURL()` para o blob
3. **Nome do arquivo**: `export-{timestamp}.xlsx`
4. **Link de download**: Elemento `<a>` com atributo `download`

### 5. Download e Limpeza

#### 5.1 Download

-   Usuário clica no link gerado
-   Browser realiza download automático
-   Arquivo salvo com timestamp no nome

#### 5.2 Limpeza de Memória

-   **Automática**: `URL.revokeObjectURL()` ao desmontar componente
-   **Manual**: Worker é terminado após conclusão
-   **Recomendação**: Usuário deve recarregar página após download

## Estágios de Progresso

| Estágio            | Descrição           | Ação Principal         |
| ------------------ | ------------------- | ---------------------- |
| `idle`             | Pronto              | Estado inicial         |
| `loading-template` | Carregando template | Fetch do arquivo .xlsx |
| `fetching-data`    | Buscando dados      | Requisições paginadas  |
| `writing-rows`     | Gravando linhas     | Escrita na worksheet   |
| `finalizing`       | Finalizando arquivo | Geração do ArrayBuffer |
| `done`             | Concluído           | Download disponível    |
| `error`            | Erro                | Exibição de erro       |

## Características Técnicas

### Performance

-   **Processamento em lotes**: 2.000 registros por vez
-   **Não-bloqueante**: Web Worker mantém UI responsiva
-   **Transferable Objects**: ArrayBuffer movido sem cópia

### Memória

-   **Streaming**: Dados não ficam todos em memória
-   **Limpeza automática**: URLs e Workers são descartados
-   **Recomendação**: Reload da página após uso intensivo

### Escalabilidade

-   **Configurável**: `total` e `pageSize` são parâmetros
-   **Adaptável**: Backend simulado pode ser substituído por API real
-   **Extensível**: Mapeamento de colunas facilmente modificável

## Personalização

Para adaptar este fluxo:

1. **Template**: Substitua `src/assets/template.xlsx`
2. **Colunas**: Modifique `columnMap` no worker
3. **Dados**: Substitua `fetchBackendPage()` por sua API
4. **Parâmetros**: Ajuste `total` e `pageSize` conforme necessário
