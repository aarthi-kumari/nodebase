import "server-only";

import prisma from "@/lib/db";
import {
  decryptCredentialValue,
  encryptCredentialValue,
} from "@/lib/credentials-crypto";

export const getCredentialValue = async (
  userId: string,
  credentialId: string,
): Promise<string> => {
  const credential = await prisma.credential.findFirst({
    where: { id: credentialId, userId },
  });

  if (!credential) {
    throw new Error("Credential not found.");
  }

  const { value, isLegacy } = decryptCredentialValue(credential.value);

  if (isLegacy) {
    await prisma.credential.update({
      where: { id: credential.id },
      data: { value: encryptCredentialValue(value) },
    });
  }

  return value;
};
