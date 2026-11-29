import { fazerLogin } from '../../support/pages/LoginPage';
import { loginApi, api } from '../../support/api';
import { TOKEN_KEY } from '../../support/constantes';

describe('Smoke Test (pós-deploy)', () => {
  it('aplicação está no ar', () => {
    cy.request('/').its('status').should('eq', 200);

    cy.visit('/');
    cy.contains('a', 'Entrar na plataforma').should('be.visible');
  });

  it('login funciona', () => {
    fazerLogin('admin');

    cy.window().its('localStorage').invoke('getItem', TOKEN_KEY).should('exist');
    cy.get('[data-sidebar="menu-button"]').should('have.length.greaterThan', 0);
  });

  it('API responde', () => {
    // Sem token: a API está no ar e protege as rotas
    api('GET', '/empresas').its('status').should('eq', 401);

    // Com token: a API responde e devolve dados
    loginApi('admin').then(({ token }) => {
      api('GET', '/empresas', token).then((res) => {
        expect(res.status).to.eq(200);
        cy.log(`API respondeu em ${res.duration} ms`);
      });
    });
  });
});