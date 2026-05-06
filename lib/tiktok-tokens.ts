import { prisma } from "@/lib/prisma";

export async function saveTikTokTokens(accessToken: string, openId: string, refreshToken?: string, expiresAt?: Date | null) {
  const existing = await prisma.socialMediaTokens.findFirst({
    where: { platform: "TIKTOK" }
  });
  const data = {
    accessToken,
    refreshToken,
    openId,
    platform: "TIKTOK" as const,
    ...(expiresAt !== undefined && { expiresAt })
  };
  if (existing) {
    await prisma.socialMediaTokens.update({
      where: { id: existing.id },
      data
    });
  } else {
    await prisma.socialMediaTokens.create({
      data
    });
  }
}

export async function getTikTokTokens() {
  return await prisma.socialMediaTokens.findFirst({
    where: { platform: "TIKTOK" }
  });
}

export async function deleteTikTokTokens() {
  const existing = await prisma.socialMediaTokens.findFirst({
    where: { platform: "TIKTOK" }
  });
  if (existing) {
    await prisma.socialMediaTokens.delete({
      where: { id: existing.id }
    });
  }
}
