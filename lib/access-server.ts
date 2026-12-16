import "server-only";
import { createHash } from "node:crypto";

/** 招待コードは、そのままでは保存しない（ハッシュだけ）。そろえた形（lib/access.ts の normalizeCode）で渡す */
export const codeHash = (normalized: string) => createHash("sha256").update(`tsugiraku-invite:${normalized}`).digest("hex");
