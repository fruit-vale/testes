import { loginApi, api } from '../../support/api';
import { TOKEN_KEY } from '../../support/constantes';

// Aceita lista simples ou paginada, em qualquer campo
function lista(body) {
  if (Array.isArray(body)) return body;
  const chave = Object.keys(body).find((k) => Array.isArray(body[k]));
  return chave ? body[chave] : [];
}

// Pega o id da empresa, seja número, objeto ou campo empresaId/empresa_id
function idDaEmpresa(item) {
  if (item == null) return null;
  if (typeof item !== 'object') return Number(item);
  return Number(item.empresaId ?? item.empresa_id ?? item.empresa?.id ?? item.id);
}

const AREAS = ['empresas', 'usuarios', 'propriedades', 'culturas', 'lotes', 'sensores'];

describe('Gestão de perfis de acesso', () => {
  it('administrador acessa todas as áreas', () => {
    cy.loginComo('admin');

    AREAS.forEach((area) => {
      cy.visit(`/${area}`);
      cy.location('pathname').should('eq', `/${area}`); // não foi barrado nem mandado ao login
    });
  });

  it('produtor vê apenas dados da sua empresa', () => {
    loginApi('produtor').then(({ token, usuario }) => {
      const empresaDoProdutor = idDaEmpresa(usuario.empresa);
      expect(empresaDoProdutor, 'produtor tem empresa').to.be.a('number').and.not.NaN;

           // Empresas: ou é bloqueado (403), ou vê só a dele
      api('GET', '/empresas', token).then((res) => {
        expect(res.status, 'GET /empresas').to.be.oneOf([200, 403]);

        if (res.status === 200) {
          lista(res.body).forEach((e) => {
            expect(Number(e.id), `empresa ${e.id}`).to.eq(empresaDoProdutor);
          });
        }
      });
      // Propriedades: só as da empresa dele
      api('GET', '/propriedades', token).then((res) => {
        expect(res.status).to.eq(200);
        lista(res.body).forEach((p) => {
          expect(idDaEmpresa(p), `propriedade ${p.id}`).to.eq(empresaDoProdutor);
        });
      });
    });
  });

  it('analista não altera cadastros', () => {
    loginApi('analista').then(({ token }) => {
      // Corpo vazio de propósito: mesmo se a permissão falhar, nada é criado
      ['/empresas', '/propriedades', '/sensores', '/usuarios'].forEach((rota) => {
        api('POST', rota, token, {}).then((res) => {
          expect(res.status, `POST ${rota}`).to.eq(403);
        });
      });
    });
  });

  it('bloqueia rota protegida sem token', () => {
    // Pela tela: sem token, volta para o login
    cy.clearLocalStorage();
    cy.visit('/empresas');
    cy.location('pathname').should('eq', '/login');
    cy.window().its('localStorage').invoke('getItem', TOKEN_KEY).should('be.null');

    // Pela API: sem token, 401
    api('GET', '/empresas').its('status').should('eq', 401);
  });
});