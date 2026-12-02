import './shared/ui/global.css';

// A configuração do zod vem antes de qualquer módulo que monte schemas (ver `app/zodConfig.ts`); o
// import estático não garante a ordem no bundle, o dinâmico em sequência garante.
await import('./app/zodConfig');
const { bootstrap } = await import('./app/bootstrap');

const container = document.getElementById('root');
if (!container) throw new Error('Elemento #root ausente no index.html.');
void bootstrap(container);
