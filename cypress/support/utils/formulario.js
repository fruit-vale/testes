// Helpers de formulário compartilhados (mesma lógica das specs de 02-funcionalidades)

// acha o campo de texto/data/número pelo rótulo
export const campo = (rotulo) =>
  cy.contains('label', rotulo).parent().find('input');

// abre a lista personalizada do campo
const abrirLista = ($campo) =>
  cy
    .wrap($campo)
    .find('button, [role="combobox"], [class*="select"]')
    .first()
    .should('not.be.disabled')
    .click();

// escolhe a primeira opção válida (select comum ou lista personalizada)
export const escolherPrimeira = (rotulo) => {
  cy.contains('label', rotulo)
    .parent()
    .then(($campo) => {
      if ($campo.find('select').length) {
        cy.wrap($campo)
          .find('select option')
          .then(($opcoes) => {
            const valida = [...$opcoes].find((o) => o.value && !o.disabled);
            cy.wrap($campo).find('select').select(valida.value);
          });
      } else {
        abrirLista($campo);
        cy.get('[role="option"], [class*="option"]').first().click();
      }
    });
};

// rola a lista aberta até achar a opção e clica nela
export const clicarOpcaoRolando = (texto, tentativas = 60) => {
  cy.get('body').then(($body) => {
    // prefere [role="option"]; só usa os seletores genéricos se não houver nenhum
    let opcoes = $body.find('[role="option"]:visible').toArray();
    if (!opcoes.length) {
      opcoes = $body
        .find('[class*="option"], [class*="item"], li')
        .not('[data-sidebar] *, [data-sidebar]')
        .toArray();
    }

    // pega o elemento mais interno que casa: um contêiner com todas as opções
    // também "contém" o texto, e clicar nele seleciona a opção errada
    const casam = opcoes.filter((el) => texto.test(el.textContent.trim()));
    const alvo = casam.find((el) => !casam.some((outro) => outro !== el && el.contains(outro)));

    if (alvo) {
      cy.wrap(alvo).scrollIntoView().click();
      return;
    }

    expect(tentativas, `tentativas de rolagem até ${texto}`).to.be.greaterThan(0);

    // acha o contêiner da lista que tem barra de rolagem e desce um pouco
    let contenedor = opcoes[0] && opcoes[0].parentElement;
    while (contenedor && contenedor.scrollHeight <= contenedor.clientHeight) {
      contenedor = contenedor.parentElement;
    }
    if (contenedor) contenedor.scrollTop += 300;

    cy.wait(150).then(() => clicarOpcaoRolando(texto, tentativas - 1));
  });
};

// escolhe a opção pelo texto (select comum ou lista personalizada, com rolagem)
export const escolherPorTexto = (rotulo, textoOpcao) => {
  cy.contains('label', rotulo)
    .parent()
    .then(($campo) => {
      if ($campo.find('select').length) {
        cy.wrap($campo).find('select').should('not.be.disabled');
        cy.wrap($campo).find('select option').should('have.length.greaterThan', 1);
        cy.wrap($campo)
          .find('select option')
          .then(($opcoes) => {
            const alvo = [...$opcoes].find((o) => textoOpcao.test(o.textContent.trim()));
            expect(alvo, `opção ${textoOpcao}`).to.exist;
            cy.wrap($campo).find('select').select(alvo.value);
          });
      } else {
        abrirLista($campo);
        clicarOpcaoRolando(textoOpcao);
      }
    });
};

// desenha um retângulo no mapa Leaflet: aproxima e clica nos 4 cantos, fechando no primeiro
export const desenharNoMapa = ({ zoom = 3, espera = 300 } = {}) => {
  cy.contains('button', /desenhar no mapa/i).click();

  const mapa = () => cy.get('.leaflet-container:visible').last();

  // o botão de zoom nem sempre conta como ":visible" (ex.: no modal de lote);
  // procura dentro do mapa visível e, se não achar, usa o primeiro da página
  const botaoZoom = () =>
    mapa().then(($mapa) => {
      const dentro = $mapa.find('.leaflet-control-zoom-in');
      return dentro.length ? dentro.first() : Cypress.$('.leaflet-control-zoom-in').first();
    });

  botaoZoom().should('exist');
  for (let i = 0; i < zoom; i++) {
    botaoZoom().click({ force: true });
    cy.wait(500);
  }
  [[150, 120], [300, 120], [300, 250], [150, 250], [150, 120]].forEach(([x, y]) => {
    mapa().click(x, y, { force: true });
    cy.wait(espera);
  });
};

// se aparecer um diálogo de confirmação, confirma
export const confirmarSeSolicitado = () => {
  cy.wait(1500);
  cy.get('body').then(($body) => {
    const confirmar = $body
      .find('[role="dialog"] button, [role="alertdialog"] button')
      .filter((i, el) =>
        /^(confirmar|confirmo|sim|ok|continuar|concluir)/i.test(el.textContent.trim())
      );
    if (confirmar.length) cy.wrap(confirmar.first()).click();
  });
};

// fecha o diálogo aberto pelo X (ou pelo primeiro botão, se não houver X)
export const fecharDialogo = () => {
  cy.get('[role="dialog"]').last().then(($dialogo) => {
    const x = $dialogo.find(
      '[data-slot="dialog-close"], button[aria-label*="echar"], button[aria-label*="lose"]'
    );
    cy.wrap(x.length ? x.first() : $dialogo.find('button').first()).click();
  });
};

// escapa texto para usar dentro de RegExp
export const escapar = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
