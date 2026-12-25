import { mergeConfig } from 'vitest/config'
import e2e from './vitest.config.e2e.mts'

const config = mergeConfig(e2e, {})
config.test.include = ['test/course-assistant/strategy-evaluation/*.step.ts']
// Lê o banco do .env, sem criar o schema dos testes.
config.test.setupFiles = []

export default config
