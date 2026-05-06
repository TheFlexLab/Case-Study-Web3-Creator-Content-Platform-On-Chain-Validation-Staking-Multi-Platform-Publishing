import { prisma } from "./prisma";
import { normalizeEmail, validateEmail } from "./email-utils";

export async function subscribeEmail(email: string, source?: string) {
  try {
    // Validate email input
    const validation = validateEmail(email);
    if (!validation.isValid) {
      throw new Error(validation.error || "Invalid email address");
    }

    // Normalize email to prevent case-sensitive duplicates
    const normalizedEmail = normalizeEmail(email);

    // Use upsert to handle duplicates gracefully at the database level
    const record = await prisma.emailSubscriber.upsert({
      where: { email: normalizedEmail },
      update: {
        // Update source if provided, but keep original creation date
        ...(source && { source }),
      },
      create: {
        email: normalizedEmail,
        source,
      },
      select: { id: true, email: true, createdAt: true, source: true },
    });

    // Check if this was a new record by comparing creation time
    const isNewRecord = record.createdAt.getTime() > Date.now() - 1000; // Within last second

    return {
      created: isNewRecord,
      already: !isNewRecord,
      record,
      message: isNewRecord
        ? "Thank you for subscribing!"
        : "You're already subscribed — thank you!",
    };
  } catch (error: any) {
    // Handle specific Prisma errors
    if (error.code === "P2002") {
      // Unique constraint violation - this shouldn't happen with upsert, but just in case
      console.warn(`Duplicate email detected despite upsert: ${email}`);
      const existing = await prisma.emailSubscriber.findUnique({
        where: { email: normalizeEmail(email) },
        select: { id: true, email: true, createdAt: true, source: true },
      });

      return {
        created: false,
        already: true,
        record: existing,
        message: "You're already subscribed — thank you!",
      };
    }

    // Log other errors and re-throw
    console.error("Error in subscribeEmail:", error);
    throw new Error("Failed to subscribe email. Please try again.");
  }
}
