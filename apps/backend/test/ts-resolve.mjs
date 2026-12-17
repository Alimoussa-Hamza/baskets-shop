// Tests unitaires (node --test) : résout les imports relatifs sans extension (« ./personalization ») vers le
// fichier .ts, comme le fait la compilation Medusa. Sans effet sur le code de production.
import { register } from "node:module"

register("data:text/javascript," + encodeURIComponent(`
export async function resolve(specifier, context, next) {
  try { return await next(specifier, context) }
  catch (err) {
    if (err?.code === "ERR_MODULE_NOT_FOUND" && /^\\.{1,2}\\//.test(specifier) && !/\\.[cm]?[jt]s$/.test(specifier)) return next(specifier + ".ts", context)
    throw err
  }
}`))
