const web3FormsAccessKey = import.meta.env["VITE_WEB3FORMS_ACCESS_KEY"]?.trim() ?? "";
const configuredSupportUrl = import.meta.env["VITE_SUPPORT_URL"]?.trim() ?? "";

function isHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export const WEB3FORMS_ACCESS_KEY = web3FormsAccessKey;
export const SUPPORT_URL = isHttpUrl(configuredSupportUrl) ? configuredSupportUrl : undefined;
