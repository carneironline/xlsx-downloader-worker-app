/// <reference lib="webworker" />
import * as XLSX from 'xlsx';
// Importa o template como URL (o Vite serve o binário). No Worker, use fetch.
// Coloque a sua planilha em src/assets/template.xlsx

import templateUrl from '../assets/template.xlsx?url';
import type {
    WorkerCommand,
    WorkerEvent,
    ProgressEvent,
    DoneEvent,
    ErrorEvent,
    GeneratePayload,
} from '../types/worker';

// Mapeamento de colunas: adapte estes campos aos cabeçalhos do seu template
// Supondo que a primeira linha (row 1) do template já contém os títulos
// e que você quer começar a escrever os dados a partir da linha 2.
const columnMap = [
    { key: 'id', col: 'A', header: 'ID' },
    { key: 'nome', col: 'B', header: 'Nome' },
    { key: 'email', col: 'C', header: 'Email' },
    { key: 'status', col: 'D', header: 'Status' },
    { key: 'valor', col: 'E', header: 'Valor' },
] as const;

type BackendItem = {
    id: number;
    nome: string;
    email: string;
    status: 'ativo' | 'inativo' | 'pendente';
    valor: number;
};

function postProgress(evt: Omit<ProgressEvent, 'type'>) {
    const msg: ProgressEvent = { type: 'progress', ...evt };
    (self as unknown as Worker).postMessage(msg);
}

function postError(error: string) {
    const msg: ErrorEvent = { type: 'error', error };
    (self as unknown as Worker).postMessage(msg);
}

function postDone(buffer: ArrayBuffer, filename: string) {
    const msg: DoneEvent = { type: 'done', buffer, filename };
    (self as unknown as Worker).postMessage(msg, [buffer]); // **transferível**
}

// Backend fake com paginação
async function fetchBackendPage(page: number, pageSize: number): Promise<BackendItem[]> {
    // Simula latência
    const FAKE_BACKEND_LATENCY_MS = 200;
    await new Promise((r) => setTimeout(r, FAKE_BACKEND_LATENCY_MS));

    const start = page * pageSize;
    return Array.from({ length: pageSize }, (_, i) => {
        const id = start + i + 1;
        return {
            id,
            nome: `Usuário ${id}`,
            email: `user${id}@exemplo.com`,
            status: id % 7 === 0 ? 'pendente' : id % 2 === 0 ? 'ativo' : 'inativo',
            valor: Math.round(Math.random() * 10000 * 100) / 100,
        };
    });
}

async function generateXlsx(payload: GeneratePayload) {
    const { total, pageSize } = payload;

    try {
        postProgress({ stage: 'loading-template', current: 0, total, message: 'Carregando template' });
        const resp = await fetch(templateUrl);
        const buf = await resp.arrayBuffer();
        const wb = XLSX.read(buf, { type: 'array' });

        // Escolha a primeira planilha do template
        const firstSheetName = wb.SheetNames[0];
        const ws = wb.Sheets[firstSheetName];

        // Opcional: validar que cabeçalhos existem (A1, B1, ...)
        // Mantemos o cabeçalho do template; começaremos a escrever na linha 2

        let written = 0;
        let rowIndex = 2; // começa após o cabeçalho

        postProgress({ stage: 'fetching-data', current: 0, total, message: 'Buscando dados (paginado)' });

        const totalPages = Math.ceil(total / pageSize);

        for (let page = 0; page < totalPages; page++) {
            const size = Math.min(pageSize, total - written);
            const pageItems = await fetchBackendPage(page, size);

            // Escreve os itens desta página na worksheet **sem acumular**
            postProgress({
                stage: 'writing-rows',
                current: written,
                total,
                message: `Gravando linhas (página ${page + 1}/${totalPages})`,
            });

            for (let i = 0; i < pageItems.length; i++) {
                const item = pageItems[i];
                for (const col of columnMap) {
                    const addr = `${col.col}${rowIndex}`;
                    const key = col.key as keyof BackendItem;
                    const v = item[key];
                    let cellType: 's' | 'n';
                    if (col.key === 'valor') {
                        cellType = 'n';
                    } else if (typeof item[key] === 'string') {
                        cellType = 's';
                    } else if (typeof item[key] === 'number') {
                        cellType = 'n';
                    } else {
                        cellType = 's';
                    }
                    const cell: XLSX.CellObject = { v, t: cellType };
                    (ws as XLSX.WorkSheet)[addr as keyof XLSX.WorkSheet] = cell;
                }
                rowIndex++;
            }

            written += pageItems.length;
            postProgress({
                stage: 'writing-rows',
                current: written,
                total,
                message: `Gravadas ${written}/${total}`,
            });
        }

        // Atualiza o range da planilha
        const range = XLSX.utils.decode_range(ws['!ref'] || 'A1:A1');
        range.e.r = Math.max(range.e.r, rowIndex - 1);
        range.e.c = Math.max(range.e.c, columnMap.length - 1);
        ws['!ref'] = XLSX.utils.encode_range(range);

        postProgress({ stage: 'finalizing', current: total, total, message: 'Gerando arquivo final' });

        const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });

        // Envia o ArrayBuffer de forma transferível
        postDone(out, `export-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.xlsx`);
    } catch (e: unknown) {
        postError(e instanceof Error ? e.message : String(e));
    }
}

self.onmessage = (ev: MessageEvent<WorkerCommand>) => {
    const data = ev.data;
    if (!data) return;
    if (data.cmd === 'generate') {
        generateXlsx(data.payload);
    }
};
