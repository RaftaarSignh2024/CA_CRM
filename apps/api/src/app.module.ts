import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { PermissionsGuard } from './common/guards/permissions.guard';
import { RequestLoggerMiddleware } from './core/logger/request-logger.middleware';
import { AuditModule } from './core/audit/audit.module';
import { PrismaModule } from './core/prisma/prisma.module';
import { TenancyModule } from './core/tenancy/tenancy.module';
import { TenancyContextInterceptor } from './core/tenancy/tenancy-context.interceptor';
import { AuthModule } from './modules/auth/auth.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { ClientsModule } from './modules/clients/clients.module';
import { TasksModule } from './modules/tasks/tasks.module';
import { TimeModule } from './modules/time/time.module';
import { BillingModule } from './modules/billing/billing.module';
import { CatalogModule } from './modules/catalog/catalog.module';
import { MatrixModule } from './modules/matrix/matrix.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { UsersModule } from './modules/users/users.module';
import { AttendanceModule } from './modules/attendance/attendance.module';
import { ExpensesModule } from './modules/expenses/expenses.module';
import { DaySheetModule } from './modules/daysheet/daysheet.module';
import { LeadsModule } from './modules/leads/leads.module';
import { DepartmentsModule } from './modules/setup/departments/departments.module';
import { InwardLocationsModule } from './modules/setup/inward-locations/inward-locations.module';
import { InwardsModule } from './modules/inwards/inwards.module';
import { OutwardsModule } from './modules/outwards/outwards.module';
import { DscModule } from './modules/dsc/dsc.module';
import { CredentialsModule } from './modules/credentials/credentials.module';
import { DocumentsModule } from './modules/documents/documents.module';
import { InsightsModule } from './modules/insights/insights.module';
import { WorkflowModule } from './modules/workflow/workflow.module';
import { TaskboardModule } from './modules/taskboard/taskboard.module';
import { RbacModule } from './modules/rbac/rbac.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '.env.local'],
    }),
    EventEmitterModule.forRoot(),
    AuditModule,
    PrismaModule,
    TenancyModule,
    AuthModule,
    NotificationsModule,
    ClientsModule,
    TasksModule,
    TimeModule,
    BillingModule,
    CatalogModule,
    MatrixModule,
    DashboardModule,
    UsersModule,
    AttendanceModule,
    ExpensesModule,
    DaySheetModule,
    LeadsModule,
    DepartmentsModule,
    InwardLocationsModule,
    InwardsModule,
    OutwardsModule,
    DscModule,
    CredentialsModule,
    DocumentsModule,
    InsightsModule,
    WorkflowModule,
    TaskboardModule,
    RbacModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    RequestLoggerMiddleware,
    {
      provide: APP_GUARD,
      useClass: PermissionsGuard,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: TenancyContextInterceptor,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestLoggerMiddleware).forRoutes('*');
  }
}
