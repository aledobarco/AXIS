import { z } from "zod";
import { parseMoneyToCents } from "@/lib/format";

export const money = (label: string) =>
  z
    .string({ error: `Informe ${label}.` })
    .transform((v, ctx) => {
      const c = parseMoneyToCents(v);
      if (c === null) {
        ctx.addIssue({ code: "custom", message: `${label[0].toUpperCase() + label.slice(1)} inválido.` });
        return z.NEVER;
      }
      return c;
    });

export const optionalMoney = (label: string) => money(label).optional();

export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida.");
export const time = z.string().regex(/^\d{2}:\d{2}$/, "Horário inválido.");
export const uuid = z.string().uuid();
