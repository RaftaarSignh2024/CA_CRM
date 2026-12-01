import { Injectable } from '@nestjs/common';
import { AsyncLocalStorage } from 'node:async_hooks';

export type RequestContext = {
  tenantId?: string;
  userId?: string;
  permissions?: string[];
};

@Injectable()
export class TenancyContextService {
  private readonly als = new AsyncLocalStorage<RequestContext>();

  run<T>(context: RequestContext, fn: () => T): T {
    return this.als.run(context, fn);
  }

  get(): RequestContext {
    return this.als.getStore() ?? {};
  }

  set(partial: Partial<RequestContext>) {
    const current = this.get();
    const next = { ...current, ...partial };
    (
      this.als as unknown as { enterWith: (store: RequestContext) => void }
    ).enterWith(next);
  }
}
