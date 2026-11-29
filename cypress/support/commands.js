import { obterCredenciais } from './pages/LoginPage';
import { TOKEN_KEY } from './constantes';

// Login pela interface com sessão em cache.
// perfil: 'admin', 'produtor' ou 'analista' (do fixtures/usuarios.json)
Cypress.Commands.add('loginComo', (perfil = 'admin') => {
  cy.session(
    perfil,
    () => {
      obterCredenciais(perfil).then(({ email, senha }) => {
        cy.visit('/login');
        cy.get('[name="email"]').type(email, { log: false });
        cy.get('[name="senha"]').type(senha, { log: false });
        cy.get('button[type="submit"]').click();
      });
      cy.location('pathname').should('not.eq', '/login');
    },
    {
      validate() {
        cy.window().its('localStorage').invoke('getItem', TOKEN_KEY).should('exist');
      },
    }
  );
});

// Mantém o nome antigo funcionando
Cypress.Commands.add('loginAdmin', () => cy.loginComo('admin'));