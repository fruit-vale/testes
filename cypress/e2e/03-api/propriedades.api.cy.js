import { loginApi, api } from '../../support/api';

// Pega o id da empresa, seja número, objeto ou campo empresaId/empresa_id
function idDaEmpresa(item) {
  if (!item) return null;
  if (typeof item === 'number' || typeof item === 'string') return Number(item);
  return Number(item.empresaId ?? item.empresa_id ?? item.empresa?.id ?? item.id);
}

describe('API - Propriedades', () => {
  it('GET retorna apenas propriedades da empresa do usuário', () => {
    loginApi('produtor').then(({ token, usuario }) => {
      const empresaDoUsuario = idDaEmpresa(usuario.empresa);
      expect(empresaDoUsuario, 'produtor tem empresa').to.be.a('number').and.not.NaN;

      api('GET', '/propriedades', token).then((res) => {
        expect(res.status).to.eq(200);

        // Se a API paginar ({ data: [...] }), usa a lista de dentro
        const lista = Array.isArray(res.body) ? res.body : res.body.data;
        expect(lista).to.be.an('array').and.not.empty;

        lista.forEach((prop) => {
          expect(idDaEmpresa(prop), `propriedade ${prop.id}`).to.eq(empresaDoUsuario);
        });
      });
    });
  });

  it('GET sem token retorna 401', () => {
    api('GET', '/propriedades').its('status').should('eq', 401);
  });
});