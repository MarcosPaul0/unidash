import { ExecutionContext, Injectable } from '@nestjs/common';
import { ThrottlerGuard, ThrottlerLimitDetail } from '@nestjs/throttler';

@Injectable()
export class RateLimitGuard extends ThrottlerGuard {
  protected async throwThrottlingException(
    context: ExecutionContext,
    detail: ThrottlerLimitDetail,
  ): Promise<void> {
    // O throttler nomeia o cabeçalho com um sufixo; o padrão HTTP é este.
    const { res } = this.getRequestResponse(context);
    res.header('Retry-After', String(detail.timeToBlockExpire));

    await super.throwThrottlingException(context, detail);
  }
}
