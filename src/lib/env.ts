/**
 * Configuração pública do Supabase. A chave publicável é feita para o navegador:
 * quem protege os dados é o RLS. Variáveis de ambiente, quando definidas, têm prioridade.
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://lliwxtjphvpomtchbfde.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_292iiAlwibQ5KbHlS06QMg_nBErTo9S";
