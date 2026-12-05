import * as utils from "../app/utils.ts";

const CORS_HEADERS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
};

function getCep(res: any, cep: string | number): void {
    const digits = String(cep).replace(/\D/g, '');

    // CEP brasileiro válido tem 8 dígitos
    if (digits.length !== 8) {
        res.writeHead(400, { ...CORS_HEADERS, 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'CEP deve conter 8 dígitos.' }));
        return;
    }

    utils.validateCep(digits)
        .then((data) => {
            res.writeHead(200, { ...CORS_HEADERS, 'Content-Type': 'application/json' });
            res.end(JSON.stringify(data));
        })
        .catch((error) => {
            res.writeHead(404, { ...CORS_HEADERS, 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: error.message }));
        });
}

export {
    getCep
}
