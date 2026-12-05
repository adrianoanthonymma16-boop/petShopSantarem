import cep from "cep-promise";

function validateCep(cepInput: string | number): Promise<any> {
  return cep(cepInput);
}


export {
    validateCep
}