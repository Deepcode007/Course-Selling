"use server";

import { revalidatePath } from "next/cache";
import { applicationFields, submitApplication } from "@/modules/creator-onboarding/applications";
import { requireCreator } from "@/modules/identity/guards";

export async function applyForStorefront(_state: string, fields: FormData)
{
    const { user } = await requireCreator();
    const result = applicationFields.safeParse(Object.fromEntries(fields));
    if (!result.success) return "Enter a storefront name, a valid address, and a description.";

    if (!await submitApplication(user.id, result.data)) return "Your application is unavailable for editing.";
    revalidatePath("/creator/onboarding");
    return "";
}
