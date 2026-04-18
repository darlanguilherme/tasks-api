import { Module } from "@nestjs/common";

import { TasksModule } from "./presentation/modules/tasks.module";

@Module({
  imports: [TasksModule],
})
export class AppModule {}
