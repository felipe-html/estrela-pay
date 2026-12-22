import { defaultState, parseState, type Result, type State } from '@/domain';

export const STORAGE_KEY = 'estrelapay:state';

/** O pedaço do AsyncStorage que o app usa; nos testes, um objeto em memória. */
export type KeyValueStorage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
};

export type Store = ReturnType<typeof createStore>;

export function createStore(storage: KeyValueStorage) {
  let state = defaultState();
  let hydrated = false;
  let hydration: Promise<void> | null = null;
  let writing: Promise<void> | null = null;
  let savedState: State | null = null;
  const listeners = new Set<() => void>();

  const notify = () => listeners.forEach((listener) => listener());

  /** Uma gravação por vez, sempre do estado mais recente: a antiga nunca sobrescreve a nova. */
  async function writeLatest(): Promise<void> {
    while (savedState !== state) {
      const target = state;
      try {
        await storage.setItem(STORAGE_KEY, JSON.stringify(target));
        savedState = target;
      } catch (error) {
        // O app segue funcionando em memória; a próxima mudança tenta gravar de novo.
        console.warn('Não foi possível salvar os dados do EstrelaPay', error);
        if (state === target) break;
      }
    }
    // Síncrono com a última checagem do laço: uma mudança seguinte inicia outra gravação.
    writing = null;
  }

  return {
    getState: () => state,
    isHydrated: () => hydrated,

    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    /** Carrega os dados salvos. Nunca rejeita: sem dados íntegros, valem os padrões. */
    hydrate(): Promise<void> {
      hydration ??= (async () => {
        let json: string | null = null;
        try {
          json = await storage.getItem(STORAGE_KEY);
        } catch (error) {
          console.warn('Não foi possível ler os dados do EstrelaPay', error);
        }
        state = parseState(json);
        savedState = state;
        hydrated = true;
        notify();
      })();
      return hydration;
    },

    /** Aplica uma função do domínio. Recusada, o estado não muda e nada é gravado. */
    apply(action: (state: State) => Result): Result {
      if (!hydrated) throw new Error('Estado usado antes de hydrate()');
      const result = action(state);
      if (result.ok && result.value !== state) {
        state = result.value;
        notify();
        writing ??= writeLatest();
      }
      return result;
    },

    /** Termina quando não há gravação pendente. */
    flush: (): Promise<void> => writing ?? Promise.resolve(),
  };
}
