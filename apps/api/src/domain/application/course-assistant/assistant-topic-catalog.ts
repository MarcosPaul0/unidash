import type { AssistantTopic } from './assistant-topic';

export class AssistantTopicCatalog {
  constructor(readonly topics: AssistantTopic[]) {}

  findById(id: string): AssistantTopic | null {
    return this.topics.find((topic) => topic.id === id) ?? null;
  }
}
