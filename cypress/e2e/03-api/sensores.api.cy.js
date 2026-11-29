import { loginApi, api } from '../../support/api';

// Aceita lista simples ou paginada ({ data: [...] })
function lista(body) {
  return Array.isArray(body) ? body : body.data;
}

// Pega o id da propriedade do sensor (propriedadeId, propriedade_id ou propriedade.id)
function idDaPropriedade(sensor) {
  return Number(sensor.propriedadeId ?? sensor.propriedade_id ?? sensor.propriedade?.id);
}

describe('API - Sensores', () => {
  it('GET /sensores retorna 200 e o formato esperado', () => {
    loginApi('admin').then(({ token }) => {
      api('GET', '/sensores', token).then((res) => {
        expect(res.status).to.eq(200);

        const sensores = lista(res.body);
        expect(sensores).to.be.an('array').and.not.empty;
        expect(sensores[0]).to.have.property('id');
      });
    });
  });
});