export type UtmHit = { p_source: string; p_medium: string; p_campaign: string; p_content: string; p_path: string };
export function tag(value: string | null | undefined): string;
export function utmHit(request: Request, response: Response): UtmHit | null;
export function recordUtm(hit: UtmHit, env: Record<string, string | undefined>): Promise<void>;
