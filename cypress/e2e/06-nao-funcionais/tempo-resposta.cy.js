import { obterCredenciais } from '../../support/pages/LoginPage';
import { API_URL } from '../../support/constantes';

const LIMITE_LOGIN = 2000;     // ms
const LIMITE_DASHBOARD = 3000; // ms

describe('Tempo de resposta', () => {
  it('login responde em menos de 2s', () => {
    obterCredenciais('admin').then(({ email, senha }) => {
      cy.request({
        method: 'POST',
        url: `${API_URL}/auth/login`,
        body: { email, senha },
        log: false,
      }).then((res) => {
        expect(res.status).to.eq(200);
        cy.log(`Login respondeu em ${res.duration} ms`);
        expect(res.duration, 'tempo do login (ms)').to.be.lessThan(LIMITE_LOGIN);
      });
    });
  });
});