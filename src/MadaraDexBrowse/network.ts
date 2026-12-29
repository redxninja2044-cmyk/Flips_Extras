import { CloudflareError, PaperbackInterceptor, type Request, type Response } from "@paperback/types";

import { DOMAIN } from "./parsers";

// Same identifying user agent Inkdex uses for this site.
const USER_AGENT = "Paperback-iOS";

export class MadaraDexInterceptor extends PaperbackInterceptor {
  override async interceptRequest(request: Request): Promise<Request> {
    return {
      ...request,
      headers: { ...request.headers, referer: `${DOMAIN}/`, "user-agent": USER_AGENT },
    };
  }

  override async interceptResponse(
    _request: Request,
    response: Response,
    data: ArrayBuffer,
  ): Promise<ArrayBuffer> {
    if (response.headers?.["cf-mitigated"] === "challenge") {
      // Paperback shows the page so the reader can complete the check themselves.
      throw new CloudflareError({
        url: `${DOMAIN}/`,
        method: "GET",
        headers: { "user-agent": USER_AGENT },
      });
    }
    return data;
  }
}
