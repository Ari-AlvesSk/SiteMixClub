/** Mesma regra do servidor (api-server/src/lib/auth.ts), para avisar enquanto a pessoa digita. */
const COMMON = ["mixclub", "mix2024", "mix2025", "mix2026", "senha", "password", "123456", "654321", "qwerty", "abc123", "admin", "goiania", "swing"];

export function adminPasswordRules(password: string, username = "") {
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(password)).length;
  const low = password.toLowerCase();
  return [
    { ok: password.length >= 12, label: "Pelo menos 12 caracteres" },
    { ok: kinds >= 3, label: "3 tipos: minúsculas, maiúsculas, números ou símbolos" },
    {
      ok: password.length > 0 && !COMMON.some((c) => low.includes(c)) && !(username.length >= 3 && low.includes(username.toLowerCase())) && !/(.)\1{3,}/.test(password),
      label: "Sem seu usuário nem palavras óbvias (mixclub, senha, 123456…)",
    },
  ];
}

export function strongEnough(password: string, username = "") {
  return adminPasswordRules(password, username).every((r) => r.ok);
}

/** Sugere uma senha forte, sem letras que confundem (0/O, 1/l). */
export function suggestPassword() {
  const sets = ["abcdefghijkmnpqrstuvwxyz", "ABCDEFGHJKLMNPQRSTUVWXYZ", "23456789", "#@%+=?*"];
  const pick = (s: string) => s[crypto.getRandomValues(new Uint32Array(1))[0] % s.length];
  const chars = [...sets.map(pick), ...Array.from({ length: 14 }, () => pick(sets.slice(0, 3).join("")))];
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}
