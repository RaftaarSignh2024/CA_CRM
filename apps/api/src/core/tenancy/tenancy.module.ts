import { Global, MiddlewareConsumer, Module, NestModule } from '@nestjs/common'
import { TenancyContextMiddleware } from './tenancy-context.middleware'
import { TenancyContextService } from './tenancy-context.service'

@Global()
@Module({
  providers: [TenancyContextService, TenancyContextMiddleware],
  exports: [TenancyContextService],
})
export class TenancyModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(TenancyContextMiddleware).forRoutes('*')
  }
}
