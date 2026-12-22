# EstrelaPay (app)

App Android em Expo SDK 58. O comportamento está em [`../docs/ESPECIFICACAO.md`](../docs/ESPECIFICACAO.md); a aparência, no protótipo da raiz.

## Rodar

```bash
npm install
```

No Expo Go (celular na mesma rede, Expo Go compatível com o SDK 58):

```bash
npm start
```

O Expo Go não lê NFC: ali a leitura usa botões de teste. Ícone, splash e NFC só existem em um build do EAS.

## Verificar

```bash
npm test
```

```bash
npm run typecheck
```

```bash
npm run lint
```

```bash
npx expo-doctor
```

`src/__tests__/flows.test.tsx` percorre o app inteiro pelos botões do leitor de teste, inclusive o critério de aceite 3.

## Builds no EAS

Rode dentro de `mobile/`.

| Perfil | Gera | Para quê |
|---|---|---|
| `preview` | APK | Instalar e jogar, com NFC |
| `development` | APK com dev client | Desenvolver com NFC, junto de `npm run start:dev-client` |
| `production` | AAB | Loja |

```bash
npx eas-cli@latest build --platform android --profile preview
```

O primeiro build pergunta sobre a chave de assinatura: deixe o EAS gerar e guardar.

## Arquitetura

```
src/
  app/         rotas do Expo Router: _layout carrega os dados e monta fluxos e avisos; (tabs) tem as três abas
  flows/       fluxos na folha inferior; steps/ tem as etapas reutilizadas (leitura, valor, confirmação…)
  components/  peças visuais: folha, cartão, botões, ranking, extrato, aviso rápido, ícones
  domain/      regras em funções puras, sem React
  state/       store com persistência, useAppState e actions
  nfc/         leitores e useCardScan
  theme/       cores, espaçamentos, raios, fontes, gradiente do cartão
```

A tela chama `actions`, que aplica uma função do domínio ao estado. Aceita, o estado muda e é salvo; recusada, nada muda.

### Estado

```tsx
const cards = useAppState((s) => s.cards); // o seletor devolve algo que já existe no estado
const result = actions.credit(uid, amount);
if (!result.ok) showError(result.error); // mensagem pronta, em português
```

- Todo valor é inteiro em **centavos**. Para exibir: `formatMoney`; `formatBalance` no total e nos cartões, que obedecem ao olho; `formatDecimal` nos Ajustes.
- `domain/keypad.ts` tem a lógica do teclado das operações.
- A montagem da partida (`Lineup`) vive na tela. A partida atual só é trocada em `actions.startGame`.
- Os dados ficam em `estrelapay:state`, com `version`. Ao mudar o formato, aumente a versão e converta em `parseState`.

### Fluxos

```tsx
const { open } = useFlow();
open({ name: 'transfer' });
```

- `FlowProvider` mostra um fluxo por vez, por cima das telas. Recusas que dispensam a folha (menos de 2 cartões, cartão em jogo) ficam em `canOpen`.
- Cada fluxo é um componente que guarda a etapa atual em `useState` e devolve uma etapa de `flows/steps/`. O estado do app só muda na última.
- Toda etapa usa `Sheet`, que exige `onCancel`: o botão Cancelar, o voltar do Android e o toque fora passam por ele.
- Para um novo fluxo: o componente, o nome em `Flow` e o caso em `FlowView`.
- `showToast(mensagem)` mostra o aviso rápido.

### Leitura de cartão

```tsx
<ScanStep
  kicker="Débito"
  title="Debitar R$ 350"
  validate={(uid) => validatePayer(store.getState(), uid, amount)} // recusa: mensagem; aceita: null
  onAccept={(uid) => actions.debit(uid, amount)}
  onCancel={onClose}
/>
```

`ScanStep` usa `useCardScan` e mostra o estado do leitor, o botão **Ativar NFC** e, só no Expo Go, os botões de teste.

- Montar liga o leitor; desmontar desliga. Em duas leituras seguidas, dê uma `key` diferente a cada etapa e use `pauseMs` na segunda para não reler o mesmo cartão.
- O hook já vibra, mantém a espera após uma recusa e retoma quando o NFC é religado.
- Validadores: `validateNewCard`, `validateLineupCard`, `validateInGame`, `validatePayer`, `validateReceiver`.
- `useReaderAvailability` serve ao cabeçalho e aos Ajustes.

| Onde roda | Leitor |
|---|---|
| Build do EAS | `nfc-reader.ts` |
| Expo Go em desenvolvimento | `expo-go-test-reader.tsx` |
| Expo Go fora de desenvolvimento | nenhum |

`react-native-nfc-manager` só pode ser carregado por `create-reader.ts`: importá-lo em outro lugar quebra o app no Expo Go.
