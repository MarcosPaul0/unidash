import { startFakeOllama } from './fake-ollama';
import { OllamaControl } from './ollama-control';

describe('Ollama control', () => {
  let ollama: Awaited<ReturnType<typeof startFakeOllama>>;
  let control: OllamaControl;

  beforeEach(async () => {
    ollama = await startFakeOllama();
    control = new OllamaControl(ollama.url, 'gemma');
  });

  afterEach(() => ollama.stop());

  it('EVAL-06 reloads the model and says how much of it is in the GPU', async () => {
    expect(await control.reset()).toBe(1_400);
    expect(ollama.state.events).toEqual(['unload', 'load']);
  });

  it('EVAL-10 identifies the Ollama version and the model', async () => {
    expect(await control.describe()).toEqual({
      ollamaVersion: '0.30.8',
      modelDigest: 'abc123',
    });
  });

  it('EVAL-09 knows whether the Ollama is running', async () => {
    expect(await control.isUp()).toBe(true);
    await ollama.stop();
    expect(await control.isUp()).toBe(false);
  });

  it('EVAL-10 names a model that is not installed', async () => {
    await expect(
      new OllamaControl(ollama.url, 'outro').describe(),
    ).rejects.toThrow('outro');
  });
});
