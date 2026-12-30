// What a logged-in *client* may call. Everything else is staff only. Add a line here when a client page needs a new API.
const ALLOWED: Array<[methods: string, path: RegExp]> = [
  ["GET POST PATCH PUT DELETE", /^\/api\/auth(\/|$)/],
  ["GET PATCH POST", /^\/api\/me$/],
  ["POST", /^\/api\/upload\/avatar$/],
  ["GET", /^\/api\/(projects|invoices|quotations|clients|tasks|my\/dashboard|my\/shoots|settings\/client-sidebar|hour-packs)$/],
  ["POST", /^\/api\/erp-events$/],
  ["GET POST", /^\/api\/support-tickets$/],
  ["GET POST", /^\/api\/payment-proofs$/],
  ["POST", /^\/api\/projects\/[^/]+\/review$/],
  ["GET", /^\/api\/deliverables$/],
  ["GET", /^\/api\/payment-proofs\/[^/]+$/],
  ["GET PATCH DELETE", /^\/api\/support-tickets\/[^/]+$/],
];

export function clientMayCall(method: string, pathname: string): boolean {
  const path = pathname.replace(/\/+$/, "");
  return ALLOWED.some(([methods, re]) => methods.split(" ").includes(method) && re.test(path));
}
