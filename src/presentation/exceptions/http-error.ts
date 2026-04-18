import { HttpException } from "@nestjs/common";

export function throwHttp(statusCode: number, message: string): never {
  throw new HttpException({ statusCode, message }, statusCode);
}
