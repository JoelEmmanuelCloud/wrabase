import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import type { RequestContext } from "./request-context";

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): RequestContext => {
    const request = ctx.switchToHttp().getRequest();
    return request.authContext as RequestContext;
  },
);
