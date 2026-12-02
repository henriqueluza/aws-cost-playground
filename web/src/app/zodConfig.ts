import { z } from 'zod';

// A CSP de produção não tem 'unsafe-eval': sem isto o zod sonda `Function('')` e o navegador
// reporta uma violação (inofensiva, mas ruído que o e2e da CSP não aceita). Este módulo é o
// primeiro import de `main.tsx` para valer antes de qualquer schema ser usado.
z.config({ jitless: true });
