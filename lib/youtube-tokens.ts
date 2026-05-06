import { prisma } from "@/lib/prisma";

export async function saveYoutubeTokens(accessToken: string, refreshToken: string, expiresAt: number) {
  const expiresAtDate = new Date(expiresAt);
  const existing = await prisma.socialMediaTokens.findFirst({
    where: { platform: "YOUTUBE" }
  });
  if (existing) {
    await prisma.socialMediaTokens.update({
      where: { id: existing.id },
      data: { accessToken, refreshToken, expiresAt: expiresAtDate }
    });
  } else {
    await prisma.socialMediaTokens.create({
      data: {
        accessToken,
        refreshToken,
        platform: "YOUTUBE",
        expiresAt: expiresAtDate
      }
    });
  }
}

export async function getYoutubeTokens() {
  return await prisma.socialMediaTokens.findFirst({
    where: { platform: "YOUTUBE" }
  });
}
