/** Textos de validação, exatamente como na especificação. */
export const messages = {
  readFailed: 'Não consegui ler esse cartão. Afaste e aproxime de novo.',
  alreadyRegistered: (label: string) => `Já cadastrado como "${label}"`,
  randomUid: 'Esse cartão muda de identificação a cada leitura e não pode ser usado.',
  noFreeColor: 'As 6 cores estão em uso. Exclua um cartão para liberar uma cor.',
  colorInUse: (label: string) => `Cor em uso por "${label}"`,
  labelRequired: 'Informe um apelido',
  labelTaken: 'Já existe um cartão com esse apelido',
  cardInGame: 'Cartão em uso na partida atual',
  cardNotRegistered: 'Cartão não cadastrado',

  needTwoCards: 'Cadastre pelo menos 2 cartões',
  needTwoPlayers: 'A partida precisa de pelo menos 2 jogadores',
  lineupNotRegistered: 'Cartão não cadastrado. Cadastre-o na aba Cartões.',
  lineupRepeatedCard: 'Esse cartão já está na partida',
  playerNameRequired: 'Informe um nome',
  playerNameTaken: 'Já existe um jogador com esse nome',

  noGame: 'Comece uma partida primeiro',
  notInGame: (label: string) => `"${label}" não está nesta partida`,
  insufficientFunds: (balance: string) => `Saldo insuficiente (${balance})`,
  samePayer: 'Esse é o cartão de quem paga. Aproxime o outro.',
  amountRequired: 'Informe um valor maior que zero',
} as const;
