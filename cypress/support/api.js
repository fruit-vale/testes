import { API_URL } from './constantes';
import { obterCredenciais } from './pages/LoginPage';

// Faz login pela API e devolve o token JWT
export function obterToken(perfil = 'admin') {
  return obterCredenciais(perfil).then(({ email, senha }) =>
    cy
      .request({
        method: 'POST',
        url: `${API_URL}/auth/login`,   // confirmar a rota
        body: { email, senha },          // confirmar os nomes dos campos
        log: false,
      })
      .its('body.access_token')          // confirmar o nome do campo do token
  );
}

// Chamada autenticada; não falha em 4xx/5xx para podermos testar erros
export function api(method, rota, token, body) {
  return cy.request({
    method,
    url: `${API_URL}${rota}`,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body,
    failOnStatusCode: false,
  });
}
// Faz login pela API e devolve { token, usuario }
export function loginApi(perfil = 'admin') {
  return obterCredenciais(perfil).then(({ email, senha }) =>
    cy
      .request({
        method: 'POST',
        url: `${API_URL}/auth/login`,
        body: { email, senha },
        failOnStatusCode: false, // trata o erro aqui, sem expor o corpo
        log: false,
      })
      .then((res) => {
        if (res.status !== 200) {
          throw new Error(
            `Login do perfil "${perfil}" falhou (${res.status}): confira as credenciais em fixtures/usuarios.json`
          );
        }
        return { token: res.body.access_token, usuario: res.body.usuario };
      })
  );
}