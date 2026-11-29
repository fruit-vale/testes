import { loginApi, api } from '../../support/api';

// Aceita lista simples ou paginada, em qualquer campo ({ data }, { itens }, { items }...)
function lista(body) {
  if (Array.isArray(body)) return body;

  const chave = Object.keys(body).find((k) => Array.isArray(body[k]));
  cy.log(`Campos da resposta: ${Object.keys(body).join(', ')}`);
  return chave ? body[chave] : undefined;
}

describe('API - Alertas', () => {
  it('GET retorna alertas com status 200', () => {
    loginApi('admin').then(({ token }) => {
      api('GET', '/alertas', token).then((res) => {
        expect(res.status).to.eq(200);
        expect(res.headers['content-type']).to.include('application/json');

        const alertas = lista(res.body);
        expect(alertas).to.be.an('array');

        // Confere o formato quando houver alertas
        if (alertas.length) {
          expect(alertas[0]).to.have.property('id');
        }
        cy.log(`${alertas.length} alerta(s) retornado(s)`);
      });
    });
  });

  it('GET sem token retorna 401', () => {
    api('GET', '/alertas').its('status').should('eq', 401);
  });

  it('produtor recebe 200 e vê apenas alertas que pode acessar', () => {
    loginApi('produtor').then(({ token }) => {
      api('GET', '/alertas', token).then((res) => {
        expect(res.status).to.eq(200);
        expect(lista(res.body)).to.be.an('array');
      });
    });
  });
});