import { prisma } from "@/lib/prisma";

export async function saveInstagramTokens(
  accessToken: string,
  userId: string,
  refreshToken?: string,
  expiresAt?: Date | null
) {
  try {
    const existing = await prisma.socialMediaTokens.findFirst({
      where: { platform: "INSTAGRAM" },
    });

    const data = {
      accessToken,
      refreshToken,
      openId: userId,
      platform: "INSTAGRAM" as const,
      ...(expiresAt !== undefined && { expiresAt }),
    };

    if (existing) {
      await prisma.socialMediaTokens.update({
        where: { id: existing.id },
        data,
      });
    } else {
      await prisma.socialMediaTokens.create({
        data,
      });
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Error saving Instagram tokens:", message);
    throw new Error("Failed to save Instagram tokens");
  }
}


export async function getInstagramTokens() {
  return await prisma.socialMediaTokens.findFirst({
    where: { platform: "INSTAGRAM" },
  });
}

