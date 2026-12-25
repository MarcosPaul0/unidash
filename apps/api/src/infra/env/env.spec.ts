import { envSchema } from './env';

const REQUIRED = {
  DB_URL: 'postgresql://localhost/unidash',
  JWT_PRIVATE_KEY: 'private',
  JWT_PUBLIC_KEY: 'public',
  JWT_ACCESS_TOKEN_EXPIRATION_SECONDS: '1200',
  JWT_INCOMING_STUDENT_EXPIRATION_DAYS: '10',
  JWT_REFRESH_TOKEN_EXPIRATION_DAYS: '7',
  SMTP_HOST: 'localhost',
  SMTP_USER: 'user',
  SMTP_PASS: 'pass',
  SMTP_FROM: 'from@example.com',
  SMTP_PORT: '1025',
  FRONTEND_BASE_URL: 'http://localhost:3000',
  ACCOUNT_ACTIVATION_URL: 'http://localhost:3000',
  PASSWORD_RESET_URL: 'http://localhost:3000',
  INCOMING_STUDENT_URL: 'http://localhost:3000',
  REFRESH_TOKEN_COOKIE: 'cookie',
};

describe('Env', () => {
  it('ASST-22 refuses an unknown provider and names the variable', () => {
    const result = envSchema.safeParse({ ...REQUIRED, LLM_PROVIDER: 'outro' });

    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.path)).toEqual([
      ['LLM_PROVIDER'],
    ]);
  });

  it('ASST-16 falls back to the local Ollama when nothing is configured', () => {
    expect(envSchema.parse(REQUIRED)).toMatchObject({
      LLM_PROVIDER: 'ollama',
      LLM_BASE_URL: 'http://localhost:11434',
      LLM_MODEL: 'gemma4:e2b-it-qat',
    });
  });

  it('ATOL-21 uses gemma4 when no model is configured', () => {
    expect(envSchema.parse(REQUIRED).LLM_MODEL).toBe('gemma4:e2b-it-qat');
  });

  it('FCAL-02 chooses the tools with structured output when nothing is configured', () => {
    expect(envSchema.parse(REQUIRED).LLM_TOOL_SELECTION).toBe(
      'structured_output',
    );
  });

  it.each(['outro', '', 'FUNCTION_CALLING'])(
    'FCAL-10 refuses "%s" as the tool selection and names the variable',
    (selection) => {
      const result = envSchema.safeParse({
        ...REQUIRED,
        LLM_TOOL_SELECTION: selection,
      });

      expect(result.error?.issues.map((issue) => issue.path)).toEqual([
        ['LLM_TOOL_SELECTION'],
      ]);
    },
  );

  it('ASTR-02 waits 120 seconds when no limit is configured', () => {
    expect(envSchema.parse(REQUIRED).LLM_TIMEOUT_SECONDS).toBe(120);
  });

  it.each(['5', '600'])('ASTR-01 accepts a limit of %s seconds', (limit) => {
    expect(
      envSchema.parse({ ...REQUIRED, LLM_TIMEOUT_SECONDS: limit })
        .LLM_TIMEOUT_SECONDS,
    ).toBe(Number(limit));
  });

  it.each(['4', '601', '30.5', 'dois', '', '-10'])(
    'ASTR-03 refuses "%s" as the limit and names the variable',
    (limit) => {
      const result = envSchema.safeParse({
        ...REQUIRED,
        LLM_TIMEOUT_SECONDS: limit,
      });

      expect(result.error?.issues.map((issue) => issue.path)).toEqual([
        ['LLM_TIMEOUT_SECONDS'],
      ]);
    },
  );
});
