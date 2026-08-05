const GRAPH_BASE_URL = "https://graph.microsoft.com/v1.0";
const CHUNKED_UPLOAD_THRESHOLD_BYTES = 4 * 1024 * 1024;
const CHUNK_SIZE_BYTES = 3 * 1024 * 1024;

export interface GraphExportConfig {
  azureTenantId: string;
  clientId: string;
  clientSecret: string;
  siteHostname: string;
  sitePath: string;
  driveName: string;
}

export class GraphExportClient {
  constructor(private readonly config: GraphExportConfig) {}

  async uploadCaseFolder(folderName: string, files: { fileName: string; content: Buffer }[]): Promise<void> {
    const token = await this.getAccessToken();
    const siteId = await this.getSiteId(token);
    const driveId = await this.getDriveId(token, siteId);
    await this.ensureFolder(token, driveId, folderName);
    for (const file of files) {
      await this.uploadFile(token, driveId, folderName, file.fileName, file.content);
    }
  }

  private async getAccessToken(): Promise<string> {
    const response = await fetch(`https://login.microsoftonline.com/${this.config.azureTenantId}/oauth2/v2.0/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: this.config.clientId,
        client_secret: this.config.clientSecret,
        scope: "https://graph.microsoft.com/.default",
      }),
    });
    if (!response.ok) {
      throw new Error(`Failed to acquire Microsoft Graph access token: ${response.status} ${await response.text()}`);
    }
    const data = (await response.json()) as { access_token: string };
    return data.access_token;
  }

  private async getSiteId(token: string): Promise<string> {
    const response = await fetch(
      `${GRAPH_BASE_URL}/sites/${this.config.siteHostname}:${this.config.sitePath}`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    if (!response.ok) {
      throw new Error(`Failed to resolve SharePoint site: ${response.status} ${await response.text()}`);
    }
    const data = (await response.json()) as { id: string };
    return data.id;
  }

  private async getDriveId(token: string, siteId: string): Promise<string> {
    const response = await fetch(`${GRAPH_BASE_URL}/sites/${siteId}/drives`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) {
      throw new Error(`Failed to list document libraries: ${response.status} ${await response.text()}`);
    }
    const data = (await response.json()) as { value: { id: string; name: string }[] };
    const drive = data.value.find((d) => d.name === this.config.driveName);
    if (!drive) {
      throw new Error(`Document library "${this.config.driveName}" not found on site`);
    }
    return drive.id;
  }

  private async ensureFolder(token: string, driveId: string, folderName: string): Promise<void> {
    const existing = await fetch(`${GRAPH_BASE_URL}/drives/${driveId}/root:/${encodeURIComponent(folderName)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (existing.ok) {
      return;
    }
    const response = await fetch(`${GRAPH_BASE_URL}/drives/${driveId}/root/children`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ name: folderName, folder: {}, "@microsoft.graph.conflictBehavior": "replace" }),
    });
    if (!response.ok) {
      throw new Error(`Failed to create destination folder: ${response.status} ${await response.text()}`);
    }
  }

  private async uploadFile(token: string, driveId: string, folderName: string, fileName: string, content: Buffer): Promise<void> {
    const itemPath = `${folderName}/${fileName}`;
    if (content.length <= CHUNKED_UPLOAD_THRESHOLD_BYTES) {
      const response = await fetch(
        `${GRAPH_BASE_URL}/drives/${driveId}/root:/${encodeURIComponent(itemPath)}:/content`,
        { method: "PUT", headers: { Authorization: `Bearer ${token}` }, body: content },
      );
      if (!response.ok) {
        throw new Error(`Failed to upload ${fileName}: ${response.status} ${await response.text()}`);
      }
      return;
    }

    const sessionResponse = await fetch(
      `${GRAPH_BASE_URL}/drives/${driveId}/root:/${encodeURIComponent(itemPath)}:/createUploadSession`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ item: { "@microsoft.graph.conflictBehavior": "replace" } }),
      },
    );
    if (!sessionResponse.ok) {
      throw new Error(`Failed to create upload session for ${fileName}: ${sessionResponse.status}`);
    }
    const session = (await sessionResponse.json()) as { uploadUrl: string };

    let offset = 0;
    while (offset < content.length) {
      const end = Math.min(offset + CHUNK_SIZE_BYTES, content.length);
      const chunk = content.subarray(offset, end);
      const chunkResponse = await fetch(session.uploadUrl, {
        method: "PUT",
        headers: {
          "Content-Length": String(chunk.length),
          "Content-Range": `bytes ${offset}-${end - 1}/${content.length}`,
        },
        body: chunk,
      });
      if (!chunkResponse.ok && chunkResponse.status !== 202) {
        throw new Error(`Chunked upload failed for ${fileName} at offset ${offset}: ${chunkResponse.status}`);
      }
      offset = end;
    }
  }
}
