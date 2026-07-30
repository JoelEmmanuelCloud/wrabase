import { Injectable } from "@nestjs/common";
import { WorkOS } from "@workos-inc/node";

@Injectable()
export class WorkosService {
  readonly client: WorkOS;
  readonly clientId: string;

  constructor() {
    const apiKey = process.env.WORKOS_API_KEY;
    const clientId = process.env.WORKOS_CLIENT_ID;
    if (!apiKey || !clientId) {
      throw new Error("WORKOS_API_KEY and WORKOS_CLIENT_ID must be configured");
    }
    this.client = new WorkOS(apiKey);
    this.clientId = clientId;
  }

  getAuthorizationUrl(redirectUri: string, state?: string): string {
    return this.client.userManagement.getAuthorizationUrl({
      provider: "authkit",
      clientId: this.clientId,
      redirectUri,
      state,
    });
  }

  async authenticateWithCode(code: string) {
    return this.client.userManagement.authenticateWithCode({
      clientId: this.clientId,
      code,
    });
  }
}
