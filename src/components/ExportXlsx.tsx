import React from 'react';
import type { WorkerEvent, WorkerStage } from '../types/worker';

const stageLabels: Record<WorkerStage, string> = {
    idle: 'Pronto',
    'loading-template': 'Carregando template',
    'fetching-data': 'Buscando dados',
    'writing-rows': 'Gravando linhas',
    finalizing: 'Finalizando arquivo',
    done: 'Concluído',
    error: 'Erro',
};

export default function ExportXlsx() {
    const [stage, setStage] = React.useState<WorkerStage>('idle');
    const [current, setCurrent] = React.useState(0);
    const [total, setTotal] = React.useState(0);
    const [message, setMessage] = React.useState<string>('');
    const [downloadUrl, setDownloadUrl] = React.useState<string | null>(null);
    const [filename, setFilename] = React.useState<string>('');
    const workerRef = React.useRef<Worker | null>(null);

    React.useEffect(() => {
        return () => {
            // cleanup ao desmontar
            if (workerRef.current) {
                workerRef.current.terminate();
                workerRef.current = null;
            }
            if (downloadUrl) URL.revokeObjectURL(downloadUrl);
        };
    }, [downloadUrl]);

    function startExport() {
        // Limpa estado anterior
        setStage('idle');
        setCurrent(0);
        setTotal(0);
        setMessage('');
        if (downloadUrl) {
            URL.revokeObjectURL(downloadUrl);
            setDownloadUrl(null);
            setFilename('');
        }

        if (workerRef.current) {
            workerRef.current.terminate();
            workerRef.current = null;
        }

        // Instancia o Worker (módulo)
        const worker = new Worker(new URL('../workers/xlsx.worker.ts', import.meta.url), { type: 'module' });
        workerRef.current = worker;

        worker.onmessage = (ev: MessageEvent<WorkerEvent>) => {
            const data = ev.data;
            if (!data) return;
            if (data.type === 'progress') {
                setStage(data.stage);
                setCurrent(data.current);
                setTotal(data.total);
                setMessage(data.message ?? '');
            } else if (data.type === 'done') {
                setStage('done');
                setMessage('Arquivo gerado com sucesso!');
                const blob = new Blob([data.buffer], {
                    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                });
                const url = URL.createObjectURL(blob);
                setDownloadUrl(url);
                setFilename(data.filename);
                // Encerrar worker para liberar memória
                worker.terminate();
                workerRef.current = null;
            } else if (data.type === 'error') {
                setStage('error');
                setMessage(data.error);
                worker.terminate();
                workerRef.current = null;
            }
        };

        // Parâmetros do backend fake (ajuste conforme necessário)
        const total = 100000; // simula 100k registros
        const pageSize = 2000; // processa em lotes para não estourar memória

        worker.postMessage({
            cmd: 'generate',
            payload: { total, pageSize },
        });
    }

    const percent = total > 0 ? Math.floor((current / total) * 100) : 0;

    return (
        <div
            style={{
                display: 'grid',
                gap: '1rem',
                maxWidth: 640,
                margin: '2rem auto',
                padding: '1rem',
                border: '1px solid #333',
                borderRadius: 12,
            }}
        >
            <button
                onClick={startExport}
                style={{
                    padding: '0.75rem 1rem',
                    borderRadius: 10,
                    cursor: 'pointer',
                    outline: 'none',
                    background: '#111',
                    color: '#fff',
                }}
            >
                Gerar planilha a partir do template
            </button>

            <div>
                <div style={{ fontWeight: 600 }}>{stageLabels[stage]}</div>
                {message && <div style={{ opacity: 0.85 }}>{message}</div>}
                <div style={{ display: 'grid', gap: 8 }}>
                    <div style={{ height: 10, background: '#222', borderRadius: 999 }}>
                        <div
                            style={{
                                height: '100%',
                                width: `${percent}%`,
                                background: '#4ade80',
                                borderRadius: 999,
                            }}
                        />
                    </div>
                    <div style={{ fontVariantNumeric: 'tabular-nums' }}>
                        {current} / {total} ({percent}%)
                    </div>
                </div>
            </div>

            {downloadUrl && (
                <div style={{ display: 'grid', gap: 8 }}>
                    <a
                        href={downloadUrl}
                        download={filename}
                        style={{
                            padding: '0.5rem 0.75rem',
                            border: '1px solid #666',
                            borderRadius: 8,
                            width: 'fit-content',
                        }}
                    >
                        Baixar {filename}
                    </a>
                    <small>Não esqueça de fechar/atualizar a página após baixar para liberar memória.</small>
                </div>
            )}
        </div>
    );
}
