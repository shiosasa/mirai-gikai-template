"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/features/auth/server/lib/auth-server";
import {
  invalidateWebCache,
  WEB_CACHE_TAGS,
} from "@/lib/utils/cache-invalidation";
import { restoreIncumbentRecord } from "../repositories/office-history-repository";

const restoreIncumbentSchema = z
  .object({
    role: z.enum(["mayor", "councillor"]),
    id: z.string().trim().min(1, "対象IDが不正です"),
  })
  .superRefine((value, ctx) => {
    if (value.role === "mayor" && !/^\d+$/.test(value.id)) {
      ctx.addIssue({ code: "custom", message: "首長IDが不正です" });
    }
    if (value.role === "councillor" && !z.uuid().safeParse(value.id).success) {
      ctx.addIssue({ code: "custom", message: "議員IDが不正です" });
    }
  });

export async function restoreIncumbent(input: unknown) {
  await requireAdmin();
  const parsed = restoreIncumbentSchema.safeParse(input);
  if (!parsed.success) {
    return {
      error: parsed.error.issues.map((issue) => issue.message).join("、"),
    };
  }
  try {
    const id = await restoreIncumbentRecord(parsed.data);
    revalidatePath("/mayor-profile");
    revalidatePath("/politicians");
    revalidatePath("/office-history");
    const invalidated = await invalidateWebCache([WEB_CACHE_TAGS.POLITICIANS]);
    return {
      data: { id },
      warning: invalidated
        ? undefined
        : "現職に戻しましたが公開サイトのキャッシュ更新に失敗しました。公開表示を確認してください。",
    };
  } catch (error) {
    console.error("Restore incumbent error:", error);
    return {
      error: error instanceof Error ? error.message : "現職に戻せませんでした",
    };
  }
}
