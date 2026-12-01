import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { TenancyContextService } from './tenancy-context.service';
import { AuthUser } from '../../common/decorators/current-user.decorator';

@Injectable()
export class TenancyContextInterceptor implements NestInterceptor {
  constructor(private readonly ctx: TenancyContextService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const user = request.user as AuthUser | undefined;

    if (user) {
      this.ctx.set({
        userId: user.userId,
        tenantId: user.tenantId,
        permissions: user.permissions,
      });
    }

    return next.handle();
  }
}
