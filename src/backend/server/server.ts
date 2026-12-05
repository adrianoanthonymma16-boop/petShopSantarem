import * as http from 'http';
import * as dotenv from 'dotenv';
import * as controller from './controller.ts';

dotenv.config();

const PORT = Number(process.env.PORT_SERVER) || 3000;

// O front (Live Server :5500) chama a API em outra origem, então o CORS é obrigatório.
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

const server = http.createServer((req: http.IncomingMessage, res: http.ServerResponse) => {
  // Ignora query string para não quebrar o roteamento
  const url = (req.url ?? '/').split('?')[0] ?? '/';

  // Preflight do CORS
  if (req.method === 'OPTIONS') {
    res.writeHead(204, CORS_HEADERS);
    res.end();
    return;
  }

  if (url === '/') {
    res.writeHead(200, { ...CORS_HEADERS, 'Content-Type': 'text/html' });
    res.end('<h1>Welcome to the server!</h1>');
    return;
  }

  if (url.startsWith('/cep/')) {
    // Só dígitos: /cep/68000-000 e /cep/68000000 viram "68000000"
    const cep = decodeURIComponent(url.slice('/cep/'.length)).replace(/\D/g, '');
    controller.getCep(res, cep);
    return;
  }

  res.writeHead(404, { ...CORS_HEADERS, 'Content-Type': 'text/html' });
  res.end('<h1>404 Not Found</h1>');
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}/`);
});
