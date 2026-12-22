# EstrelaPay: especificação

App Android que substitui a maquininha física do Banco Imobiliário. O celular lê cartões RFID/NFC só para saber **quem** é o cartão; saldo e contas ficam no app.

- **Referência visual:** o protótipo na raiz (`index.html`, `styles.css`, `app.js`) e as telas em `docs/telas/`.
- **Em caso de divergência:** esta especificação vale para comportamento; o protótipo vale para aparência e textos.
- Itens marcados com **[decisão]** foram definidos durante a especificação, não pedidos pelo usuário.

## 1. Conceitos

| Conceito | Definição |
|---|---|
| Cartão | Cartão físico cadastrado: UID, apelido e cor da etiqueta. Persiste entre partidas |
| Jogador | Nome dado a um cartão em uma partida, com um saldo. Só existe na partida |
| Partida | Jogadores, saldos e extrato. Há no máximo uma em andamento |
| Cartão ocioso | Cadastrado, mas fora da partida atual |

## 2. Regras gerais

1. Nada é gravado no cartão. Só o UID é lido.
2. O UID é normalizado: maiúsculas, somente hexadecimais, bytes separados por `:` (ex.: `A3:4F:12:9C`).
3. Toda operação sobre saldo exige a apresentação do cartão. Tocar em um jogador na tela não faz nada.
4. Não existe cadastro manual de UID.
5. Cartão não cadastrado nunca entra em partida nem é cadastrado durante a montagem dela.
6. Saldo nunca fica negativo.
7. Uma leitura inválida mostra o erro, vibra e **continua esperando** outro cartão. Não fecha a tela.
8. Cancelar em qualquer etapa não altera nada. O botão voltar do Android e o toque fora da folha equivalem a Cancelar.
9. Tudo é salvo no aparelho a cada mudança e sobrevive ao fechamento do app. Sem servidor, sem login, funciona offline.
10. Interface em português do Brasil, orientação retrato, tema escuro único.

### Dinheiro

- **[decisão]** Internamente os valores são inteiros em **centavos**.
- Exibição: `R$ 15.000` quando não há centavos; `R$ 17.000,50` quando há.
- Ajustes: sempre com duas casas (`15.000,00`). Os dígitos entram pelos centavos (`2500000` vira `25.000,00`), até 11 dígitos.
- Teclado das operações: somente reais inteiros, até 9 dígitos.

## 3. Dados

```ts
type ColorId = 'roxo' | 'azul' | 'rosa' | 'laranja' | 'vermelho' | 'amarelo';
type Card = { uid: string; label: string; color: ColorId; createdAt: number };
type Player = { uid: string; name: string; balance: number };           // centavos
type LogEntry =
  | { type: 'start'; at: number; amount: number; count: number }
  | { type: 'credit' | 'shortcut'; at: number; amount: number; to: string }
  | { type: 'debit'; at: number; amount: number; from: string }
  | { type: 'transfer'; at: number; amount: number; from: string; to: string }
  | { type: 'reset'; at: number; amount: number }
  | { type: 'join'; at: number; amount: number; to: string }
  | { type: 'leave'; at: number; amount: number; from: string }
  | { type: 'rename'; at: number; from: string; to: string };
type Game = { startedAt: number; players: Player[]; log: LogEntry[] }; // mais recente primeiro, máx. 300
type Ranking = { endedAt: number; players: { name: string; balance: number; color: ColorId | null }[] };
type Settings = { initialBalance: number; shortcutAmount: number; showBalances: boolean };
type State = { version: 1; settings: Settings; cards: Card[]; game: Game | null; lastRanking: Ranking | null };
```

Padrões: saldo inicial R$ 25.000,00, atalho R$ 2.000,00, saldos visíveis.

Dados ausentes ou corrompidos: iniciar com os padrões, sem travar.

### Cores

| id | Nome | Cor | Texto sobre a cor |
|---|---|---|---|
| roxo | Roxo | `#7b3f9e` | branco |
| azul | Azul | `#4fb3e8` | `#14182b` |
| rosa | Rosa | `#d63d8f` | branco |
| laranja | Laranja | `#f08a24` | branco |
| vermelho | Vermelho | `#d42a35` | branco |
| amarelo | Amarelo | `#f2c230` | `#14182b` |

Uma cor por cartão, sem repetir. Por isso o limite é de 6 cartões.

## 4. Fluxos

### 4.1 Leitura do cartão (comum a todos)

Folha inferior com rótulo, título, instrução, animação de ondas, linha de status e Cancelar. O leitor liga ao abrir e desliga ao fechar, por qualquer caminho.

| Situação | Mensagem |
|---|---|
| Ligando | `Ativando NFC…` |
| Pronto | `Pronto! Aproxime o cartão do celular` |
| Intervalo entre os dois cartões da transferência | `Afaste o cartão e aguarde…` |
| Sem NFC | `Este aparelho não tem leitor NFC.` |
| NFC desligado | `O NFC está desligado.` com botão **Ativar NFC**, que abre os ajustes do Android. Ao voltar, a leitura recomeça sozinha |
| Falha de leitura | `Não consegui ler esse cartão. Afaste e aproxime de novo.` |

Vibração: curta (80 ms) ao aceitar; dupla (60-40-60 ms) ao recusar.

### 4.2 Cadastrar cartão

1. Aba Cartões, **Cadastrar cartão**. Desativado com 6 cartões, com a frase `As 6 cores estão em uso. Exclua um cartão para liberar uma cor.`
2. Ler o cartão. Se já existe: `Já cadastrado como "<apelido>"`.
   - **[decisão]** UID de 4 bytes iniciado por `08` é aleatório e muda a cada leitura (celulares e alguns cartões bancários). Recusar: `Esse cartão muda de identificação a cada leitura e não pode ser usado.`
3. Formulário: prévia do cartão, 6 cores e apelido.
   - Começa na primeira cor livre. Cor em uso fica desativada e mostra o apelido do dono.
   - O apelido acompanha a cor (`Cartão Vermelho`) até o usuário editá-lo.
   - Apelido obrigatório, até 24 caracteres, único sem diferenciar maiúsculas. Erros: `Informe um apelido`, `Já existe um cartão com esse apelido`.
4. Salvar: aviso `Cartão cadastrado`.

### 4.3 Editar e excluir

- Editar abre o mesmo formulário (cor e apelido). O UID não muda. Permitido durante a partida.
- Excluir pede confirmação e libera a cor. Cartão em jogo não pode ser excluído: `Cartão em uso na partida atual`.

### 4.4 Nova partida

1. Se houver partida em andamento, confirmar o descarte. A partida atual só é substituída quando a nova começa.
2. Com menos de 2 cartões cadastrados: aviso `Cadastre pelo menos 2 cartões` e abrir a aba Cartões.
3. Repetir para cada jogador: ler o cartão, depois pedir o nome.
   - Não cadastrado: `Cartão não cadastrado. Cadastre-o na aba Cartões.`
   - Repetido: `Esse cartão já está na partida`.
   - Nome até 30 caracteres. Vazio vira `Jogador N`. Repetido, inclusive o automático: `Já existe um jogador com esse nome`.
   - Cancelar o nome volta para a leitura do mesmo jogador.
   - Quem já entrou aparece em etiquetas com cor e nome.
4. A partir de 2 jogadores aparece **Começar com N**. Quando todos os cartões cadastrados entram, a partida começa sozinha.
5. Cancelar com jogadores já adicionados pede confirmação.
6. Todos começam com o saldo inicial. O extrato registra o início.

### 4.5 Operações

Ordem: **valor, depois cartão**.

| Operação | Passos | Recusas |
|---|---|---|
| Creditar | Valor; cartão | Fora da partida |
| Atalho | Cartão (valor vem dos Ajustes) | Fora da partida |
| Debitar | Valor; cartão | Fora da partida; saldo insuficiente |
| Transferir | Valor; cartão de quem paga; cartão de quem recebe | Fora da partida; saldo insuficiente de quem paga; mesmo cartão nas duas etapas |

- Fora da partida: `"<apelido>" não está nesta partida` ou `Cartão não cadastrado`.
- Saldo insuficiente: `Saldo insuficiente (R$ X)`.
- Mesmo cartão: `Esse é o cartão de quem paga. Aproxime o outro.`
- Na transferência, o segundo cartão só é aceito 2 segundos depois do primeiro, para o cartão de quem paga não ser lido duas vezes. Até lá, ele é ignorado sem erro nem vibração.
- A transferência é atômica: os dois saldos mudam juntos ou nenhum muda.
- Cada operação concluída entra no extrato e mostra o resultado com o novo saldo.
- Teclado: dígitos, `000`, apagar, atalhos +100, +500, +1k, +2k, +5k e Limpar. Continuar só ativa com valor maior que zero.

### 4.6 Reiniciar

Teclado preenchido com o saldo inicial (sem centavos), editável; depois confirmação. Todos os jogadores da partida recebem o valor. Jogadores, cartões e extrato são mantidos, e o extrato registra o reinício.

### 4.7 Encerrar e ranking

- **Encerrar** e **Ranking** abrem a mesma folha: jogadores da partida por saldo decrescente, medalhas nos 3 primeiros, sem cartões ociosos. Empate mantém a ordem de entrada.
- **Voltar ao jogo** fecha. **Encerrar partida** guarda o ranking como última partida e remove a partida.

### 4.8 Editar jogadores

**Editar**, ao lado de "Cartões na partida", abre a lista de jogadores com a partida em andamento. Cada mudança é salva na hora, entra no extrato e volta para a lista.

- **Mudar o nome:** mesmas regras da nova partida, mas vazio é recusado: `Informe um nome`. **[decisão]** Os registros antigos do extrato mantêm o nome da época.
- **Remover:** pede confirmação. **[decisão]** O saldo sai do jogo, e o cartão vira ocioso. Com 2 jogadores, não é possível remover.
- **Adicionar cartão:** ler um cartão cadastrado e ocioso, depois pedir o nome. **[decisão]** Entra com o saldo inicial dos Ajustes. Nome vazio vira o primeiro `Jogador N` livre. Sem cartões ociosos, o botão não aparece.

### 4.9 Ajustes

- Saldo inicial e valor do atalho: maiores que zero (`Informe um valor maior que zero` restaura o anterior). Mudar o saldo inicial não afeta a partida em andamento.
- Leitor NFC: Disponível, Desligado ou Indisponível.
- Apagar todos os dados: pede confirmação e volta aos padrões.

## 5. Telas

Navegação inferior: **Início**, **Cartões**, **Ajustes**. Cabeçalho fixo com logo, nome, estado do leitor e botão do olho.

O botão do olho mostra ou esconde o total e os saldos nos cartões (`R$ ••••••`). Resultados das operações, extrato e ranking continuam visíveis. A escolha fica salva.

| Tela | Referência em `docs/telas/` |
|---|---|
| Início sem partida / com última partida | `01`, `23` |
| Início com partida / saldos ocultos | `18`, `19` |
| Cartões, cadastro | `02`, `03`, `04` |
| Ajustes | `05` |
| Nova partida | `06`, `07`, `08` |
| Creditar | `09`, `10`, `11` |
| Debitar | `12`, `13` |
| Transferir | `14`, `15`, `16` |
| Reiniciar | `20`, `21` |
| Encerrar | `22` |

Início com partida, de cima para baixo: total em jogo, 6 botões em grade 3×2 (Creditar, Debitar, Transferir; Reiniciar, Encerrar, Nova partida), faixa amarela do atalho, cartões em 2 colunas, extrato (30 mais recentes).

### Cores da interface

| Uso | Cor |
|---|---|
| Fundo | `#070b1c` |
| Superfície / elevada | `#121a33` / `#1b2547` |
| Linha | `#263257` |
| Texto / secundário | `#f2f4fb` / `#8c95b4` |
| Ação principal | `#2f5bea` |
| Destaque e atalho | `#ffd23f` |
| Crédito / débito / transferência | `#2fc77a` / `#ef4150` / `#7aa0ff` |

Medidas, raios e tamanhos: `styles.css`. Ícones: traços SVG em `ICONS`, no `app.js`.

Acessibilidade: áreas de toque de ao menos 44 dp, rótulo em botões só com ícone, e a cor nunca como única informação (o apelido sempre aparece).

## 6. Marca

Arquivos prontos em `marca/`, feitos a partir da logo fornecida pelo usuário (`logo-original.webp`).

| Arquivo | Uso |
|---|---|
| `icon.png` | Ícone geral |
| `adaptive-icon-foreground.png`, `-background.png`, `-monochrome.png` | Ícone adaptável do Android |
| `splash-icon.png` | Splash, sobre fundo `#070b1c` |

A logo é marca registrada da Estrela. O uso previsto é pessoal, com distribuição interna. Publicar na Play Store exigiria autorização ou outra marca.

## 7. Técnica

- **Projeto:** Expo SDK 58, TypeScript, em `mobile/`. Só Android.
- **EAS:** projectId `ca18cab7-44c5-484d-8b31-f1a3a3b67b92`.
- **Pacote Android [decisão]:** `com.felipeoliveira95.estrelapay`. Não pode mudar depois de publicado.
- **Perfis EAS [decisão]:** `development` (APK com dev client), `preview` (APK para instalar direto) e `production` (AAB).
- **NFC:** `react-native-nfc-manager`, em *reader mode*, tecnologias A/B/F/V e **sem checagem NDEF**. Basta o UID, então cartões MIFARE Classic dos kits de Arduino servem mesmo em celulares que não leem o conteúdo deles.
- **Armazenamento:** AsyncStorage.
- **Regras de negócio** em funções puras, separadas da interface e testadas.

### Expo Go e NFC

O Expo Go **não consegue ler NFC**: a biblioteca exige código nativo que ele não tem. Ele também mostra o próprio ícone e a própria splash.

| Onde | Serve para testar |
|---|---|
| Expo Go | Telas, fluxos, contas e armazenamento |
| Build do EAS (`development` ou `preview`) | Tudo, inclusive NFC, ícone e splash |

**[decisão]** Para os fluxos não travarem no Expo Go, a tela de leitura mostra ali um **leitor de teste**: botões que entregam o UID dos cartões cadastrados. No cadastro, e só nele, há também um botão de cartão novo. Regras:

- Só existe quando o app roda no Expo Go **e** em desenvolvimento. Não há ajuste para ligá-lo.
- Nunca aparece nem é usado em builds do EAS. Sem NFC, um build mostra a mensagem de erro da seção 4.1.
- Fica em um módulo isolado, atrás da mesma interface do leitor real, para ser removido apagando um arquivo.

## 8. Critérios de aceite

1. Cadastrar 6 cartões com cores diferentes; o 7º é impedido.
2. Montar partida com 4 dos 6 cartões; os 2 ociosos são recusados nas operações e não aparecem no ranking.
3. Partindo de R$ 25.000 cada: creditar 1.500 para Ana, debitar 350 de Bruno, transferir 3.000 de Ana para Caio e usar o atalho em Caio. Resultado: Ana 23.500, Bruno 24.650, Caio 30.000, Duda 25.000.
4. Débito e transferência acima do saldo são recusados sem alterar nada.
5. Fechar e reabrir o app mantém partida, saldos, extrato, cartões e ajustes.
6. Com atalho de R$ 2.000,50, o saldo soma os centavos corretamente.
7. Em aparelho real, com build do EAS: ler um cartão do kit Arduino; desligar o NFC, ver o aviso e retomar ao religar.
8. Nenhum vestígio do leitor de teste em um build do EAS.
