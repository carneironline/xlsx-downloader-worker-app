export type WorkerStage =
    | 'idle'
    | 'loading-template'
    | 'fetching-data'
    | 'writing-rows'
    | 'finalizing'
    | 'done'
    | 'error';

export type ProgressEvent = {
    type: 'progress';
    stage: WorkerStage;
    current: number;
    total: number;
    message?: string;
};

export type DoneEvent = {
    type: 'done';
    // ArrayBuffer transferível com o XLSX final
    buffer: ArrayBuffer;
    filename: string;
};

export type ErrorEvent = {
    type: 'error';
    error: string;
};

export type WorkerEvent = ProgressEvent | DoneEvent | ErrorEvent;

export type GeneratePayload = {
    /** total de registros simulados no backend fake */
    total: number;
    /** tamanho da página/lote */
    pageSize: number;
};

export type WorkerCommand = { cmd: 'generate'; payload: GeneratePayload };
