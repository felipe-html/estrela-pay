# EstrelaPay

Uma maquininha moderna para o Banco Imobiliário: um app Android que identifica os jogadores por cartões RFID/NFC.

## Como nasceu

Tenho um Banco Imobiliário em casa, daqueles com maquininha de cartão. Só que operar a maquininha manualmente toma muito tempo do banqueiro, e o trabalho dele não é auditável: se alguém duvida de um saldo, não há como conferir o que aconteceu.

Daí veio a vontade de ter uma maquininha mais moderna. O celular virou a maquininha, e cada jogador ganhou um cartão RFID.

- **Mais rápido:** o banqueiro digita o valor, aproxima o cartão e pronto.
- **Auditável:** toda operação fica registrada no extrato da partida.

O cartão só diz **quem** é o jogador; nada é gravado nele. Saldos e extrato ficam no celular, sem servidor e sem internet.

## O que é necessário para jogar

- Um celular Android com NFC.
- De 2 a 6 cartões ou tags RFID de 13,56 MHz. Os dos kits de Arduino (MIFARE Classic) servem.

## Build para Android

O Android é a única versão que pretendemos lançar.

Você precisa de:

- [Node.js](https://nodejs.org) LTS e npm.
- Uma conta gratuita no [Expo](https://expo.dev). O build roda na nuvem, pelo EAS: não é preciso instalar o Android Studio.

Instale as dependências:

```bash
cd mobile
npm install
```

Entre na sua conta do Expo:

```bash
npx eas-cli@latest login
```

Se este projeto não for seu no Expo, apague `owner` e `extra.eas.projectId` de `mobile/app.json` e crie o seu:

```bash
npx eas-cli@latest init
```

Gere o APK:

```bash
npx eas-cli@latest build --platform android --profile preview
```

No primeiro build, deixe o EAS gerar e guardar a chave de assinatura. No fim, ele mostra um link para baixar o APK e instalar no celular.

## Mais detalhes

- [`mobile/README.md`](mobile/README.md): desenvolvimento, testes e arquitetura.
- [`docs/ESPECIFICACAO.md`](docs/ESPECIFICACAO.md): regras e comportamento do app.
- `index.html`, na raiz: o protótipo web que deu origem ao app.

## Aviso

Projeto pessoal, sem fins comerciais e sem vínculo com a Estrela. Banco Imobiliário e a logo da Estrela são marcas de seus donos.
