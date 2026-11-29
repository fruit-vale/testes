import { fazerLogin } from '../../support/pages/LoginPage';
import { sair } from '../../support/pages/Sidebar';
import { TOKEN_KEY } from '../../support/constantes';
import {
  campo,
  escolherPrimeira,
  escolherPorTexto,
  desenharNoMapa,
  confirmarSeSolicitado,
  fecharDialogo,
  escapar,
} from '../../support/utils/formulario';

// Fluxo ponta a ponta, encadeando os cadastros pelas dependências do sistema:
// login > propriedade > lote (na propriedade nova) > sensor (no lote novo) > alertas > logout
describe('Regressão - Fluxo completo', () => {
  const sufixo = Date.now();
  const dados = {
    propriedade: `Fazenda Regressao ${sufixo}`,
    sensor: `sensor-regressao-${sufixo}`, // sem espaços: vira o usuário MQTT
    cultura: /manga.*tommy/i,
    estado: /pernambuco/i,
    municipio: /^recife$/i,
    dataPlantio: '2026-11-22',
    previsaoColheita: '2027-03-22',
    dataInstalacao: '2026-11-22',
  };

  it('login > cadastro de propriedade > lote > sensor > alerta > logout', () => {
    // ---------- 1. Login ----------
    cy.log('**1. Login**');
    fazerLogin('admin');
    cy.window().its('localStorage').invoke('getItem', TOKEN_KEY).should('exist');
    cy.get('[data-sidebar="menu-button"]').should('have.length.greaterThan', 0);

    // ---------- 2. Cadastro de propriedade ----------
    cy.log('**2. Cadastro de propriedade**');
    cy.visit('/propriedades');
    cy.contains('button', /nova propriedade/i).click();
    cy.contains(/nova propriedade/i).should('be.visible');

    escolherPrimeira(/empresa/i);
    campo(/^nome/i).type(dados.propriedade);
    escolherPorTexto(/estado/i, dados.estado);
    cy.contains('label', /estado/i).parent().should('contain', 'Pernambuco');
    escolherPorTexto(/munic[ií]pio/i, dados.municipio);
    cy.contains('label', /munic[ií]pio/i).parent().should('contain', 'Recife');

    cy.wait(2000); // o mapa vai até o município escolhido
    desenharNoMapa({ zoom: 3 });

    cy.contains('button', /cadastrar propriedade/i).click();
    confirmarSeSolicitado();

    cy.contains('button', /cadastrar propriedade/i).should('not.exist');
    cy.contains(dados.propriedade).should('be.visible');

    // ---------- 3. Cadastro de lote na propriedade nova ----------
    cy.log('**3. Cadastro de lote**');
    cy.visit('/cultivos');
    cy.contains('button', /novo lote/i).click();
    cy.contains(/novo lote/i).should('be.visible');

    campo(/identificação/i).should('have.attr', 'readonly');
    escolherPorTexto(/propriedade/i, new RegExp(escapar(dados.propriedade)));
    escolherPorTexto(/cultura/i, dados.cultura);
    campo(/data de plantio/i).type(dados.dataPlantio);

    // previsão de colheita: calculada pelo sistema ou digitada
    cy.wait(500);
    campo(/previsão de colheita/i).then(($input) => {
      if ($input.is(':disabled') || $input.attr('readonly')) {
        cy.wrap($input).should('not.have.value', '');
      } else {
        cy.wrap($input).clear().type(dados.previsaoColheita);
      }
    });

    desenharNoMapa({ zoom: 10 });
    campo(/área \(ha\)/i).clear().type('2'); // garante a área mesmo sem contorno

    cy.contains('button', /cadastrar lote/i).click();

    // modal do lote novo: "Lote N — <propriedade>"; guarda o "Lote N" para o sensor
    cy.contains(new RegExp(`lote \\d+ — .*${escapar(dados.propriedade)}`, 'i'))
      .should('be.visible')
      .invoke('text')
      .then((texto) => {
        const lote = texto.match(/lote \d+/i)[0];
        cy.wrap(lote).as('lote');
      });

    fecharDialogo();
    cy.contains(/lote \d+ — /i).should('not.exist');

    // ---------- 4. Cadastro de sensor no lote novo ----------
    cy.log('**4. Cadastro de sensor**');
    cy.visit('/sensores');
    cy.contains('button', /cadastrar sensor/i).click();

    campo(/identificador/i).type(dados.sensor);
    cy.get('@lote').then((lote) => {
      // "(?!\d)" evita que "Lote 1" case com "Lote 12"
      escolherPorTexto(/lote/i, new RegExp(`${escapar(lote)}(?!\\d)`, 'i'));
    });
    campo(/data de instalação/i).type(dados.dataInstalacao);
    cy.contains('button', /usar temperatura e umidade/i).click();

    // com o modal aberto existem 2 botões "Cadastrar sensor"; o do modal é o último
    cy.get('button:contains("Cadastrar sensor")').last().click();

    cy.contains(/sensor cadastrado/i).should('be.visible');
    cy.contains(dados.sensor).should('be.visible');
    cy.contains('button', /continuar: configurar a placa/i).click();

    cy.contains(/configurar a placa no arduino ide/i).should('be.visible');
    cy.contains('button', /^concluir$/i).scrollIntoView().should('be.visible').click();

    cy.contains(/configurar a placa no arduino ide/i).should('not.exist');
    cy.contains(dados.sensor).should('be.visible');

    // ---------- 5. Leituras e alertas ----------
    cy.log('**5. Leituras e alertas**');
    cy.intercept('GET', '**/alertas*').as('alertas');
    cy.visit('/leituras-alertas');

    cy.wait('@alertas').its('response.statusCode').should('eq', 200);
    cy.contains(/alertas|leituras/i).should('be.visible');
    cy.get('table, [role="table"], ul, [class*="card"]').should('exist');

    // ---------- 6. Logout ----------
    cy.log('**6. Logout**');
    sair();
    cy.location('pathname').should('match', /^\/(login)?$/);
    cy.window().its('localStorage').invoke('getItem', TOKEN_KEY).should('be.null');

    // rota protegida volta para o login depois de sair
    cy.visit('/propriedades');
    cy.location('pathname').should('eq', '/login');
  });
});
