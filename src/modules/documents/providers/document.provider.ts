import type { Prisma, Template } from "@prisma/client";

import { prisma } from "@/modules/database/client/prisma";
import { CV_TEMPLATE_OPTIONS, DEFAULT_CV_TEMPLATE } from "@/modules/documents/domain/cv-template";
import type {
  CoverLetterContent,
  CvContent,
  CvTemplateSlug,
  DocumentSummary,
  DocumentType,
} from "@/types/documents";

const prismaTemplateBySlug = CV_TEMPLATE_OPTIONS.filter((template) => !template.isBlank).reduce<Record<string, string>>(
  (accumulator, template) => {
    accumulator[template.slug] = template.name;
    return accumulator;
  },
  {},
);

function parseDocumentContent(content: Prisma.JsonValue | null): CvContent | CoverLetterContent | null {
  if (!content || typeof content !== "object" || Array.isArray(content)) {
    return null;
  }

  return content as unknown as CvContent | CoverLetterContent;
}

function mapPaymentStatus(status: string | null): DocumentSummary["access"]["status"] {
  switch (status) {
    case "PENDING":
      return "pending";
    case "REQUIRES_ACTION":
      return "requires_action";
    case "SUCCEEDED":
      return "succeeded";
    case "FAILED":
      return "failed";
    case "CANCELED":
      return "canceled";
    case "REFUNDED":
      return "refunded";
    default:
      return null;
  }
}

function mapDocumentSummary(document: {
  id: string;
  title: string;
  type: "CV" | "COVER_LETTER";
  status: "DRAFT" | "GENERATED" | "ARCHIVED";
  updatedAt: Date;
  content: Prisma.JsonValue | null;
  template: Pick<Template, "id" | "slug" | "name"> | null;
  payments?: Array<{
    id: string;
    status: string;
    provider: "STRIPE" | "PAYPAL";
    unlockedAt: Date | null;
    updatedAt: Date;
  }>;
}): DocumentSummary {
  const successfulPayment = document.payments?.find((payment) => payment.status === "SUCCEEDED" && payment.unlockedAt);
  const latestPayment = document.payments?.[0] ?? null;

  return {
    id: document.id,
    title: document.title,
    type: document.type,
    status: document.status,
    updatedAt: document.updatedAt.toISOString(),
    template: document.template
      ? {
          id: document.template.id,
          slug: document.template.slug,
          name: document.template.name,
        }
      : null,
    content: parseDocumentContent(document.content),
    access: {
      unlocked: Boolean(successfulPayment),
      status: mapPaymentStatus(successfulPayment?.status ?? latestPayment?.status ?? null),
      paymentId: successfulPayment?.id ?? latestPayment?.id ?? null,
      provider: successfulPayment?.provider === "STRIPE"
        ? "stripe"
        : successfulPayment?.provider === "PAYPAL"
          ? "paypal"
          : latestPayment?.provider === "STRIPE"
            ? "stripe"
            : latestPayment?.provider === "PAYPAL"
              ? "paypal"
              : null,
    },
  };
}

export async function ensureCvTemplates() {
  await Promise.all(
    CV_TEMPLATE_OPTIONS.filter((template) => !template.isBlank).map((template) =>
      prisma.template.upsert({
        where: { slug: template.slug },
        update: {
          name: template.name,
          description: template.description,
        },
        create: {
          slug: template.slug,
          name: template.name,
          description: template.description,
        },
      }),
    ),
  );
}

export async function listDocumentsByUserId(userId: string) {
  const documents = await prisma.document.findMany({
    where: { userId },
    include: {
      template: {
        select: {
          id: true,
          slug: true,
          name: true,
        },
      },
      payments: {
        select: {
          id: true,
          status: true,
          provider: true,
          unlockedAt: true,
          updatedAt: true,
        },
        orderBy: { updatedAt: "desc" },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  return documents.map(mapDocumentSummary);
}

export async function getDocumentByIdForUser(documentId: string, userId: string) {
  const document = await prisma.document.findFirst({
    where: {
      id: documentId,
      userId,
    },
    include: {
      template: {
        select: {
          id: true,
          slug: true,
          name: true,
        },
      },
      payments: {
        select: {
          id: true,
          status: true,
          provider: true,
          unlockedAt: true,
          updatedAt: true,
        },
        orderBy: { updatedAt: "desc" },
      },
    },
  });

  return document ? mapDocumentSummary(document) : null;
}

export async function getUserEmailByDocumentId(documentId: string) {
  const document = await prisma.document.findUnique({
    where: { id: documentId },
    select: {
      user: {
        select: {
          email: true,
        },
      },
    },
  });

  return document?.user.email ?? null;
}

export async function deleteDocumentForUser(documentId: string, userId: string) {
  const document = await prisma.document.findFirst({
    where: {
      id: documentId,
      userId,
    },
    select: {
      id: true,
    },
  });

  if (!document) {
    return null;
  }

  await prisma.document.delete({
    where: {
      id: document.id,
    },
  });

  return { id: document.id };
}

export async function createDocument(input: {
  userId: string;
  title: string;
  type: DocumentType;
  status?: "DRAFT" | "GENERATED" | "ARCHIVED";
  template?: CvTemplateSlug;
  content?: CvContent | CoverLetterContent | null;
}) {
  await ensureCvTemplates();

  const resolvedTemplate = input.template && input.template !== "blank" ? input.template : DEFAULT_CV_TEMPLATE;
  const templateId = input.type === "CV"
    ? (await prisma.template.findUnique({ where: { slug: resolvedTemplate } }))?.id ?? null
    : null;

  return prisma.document.create({
    data: {
      userId: input.userId,
      title: input.title,
      type: input.type,
      status: input.status,
      templateId,
      content: input.content as Prisma.InputJsonValue | undefined,
    },
    include: {
      template: {
        select: {
          id: true,
          slug: true,
          name: true,
        },
      },
      payments: {
        select: {
          id: true,
          status: true,
          provider: true,
          unlockedAt: true,
          updatedAt: true,
        },
        orderBy: { updatedAt: "desc" },
      },
    },
  });
}

export async function upsertCvDocument(input: {
  userId: string;
  title: string;
  template: CvTemplateSlug;
  content: CvContent;
}) {
  await ensureCvTemplates();

  const resolvedTemplate = input.template === "blank" ? DEFAULT_CV_TEMPLATE : input.template;
  const template = await prisma.template.findUnique({ where: { slug: resolvedTemplate } });

  if (!template) {
    throw new Error(`Template introuvable: ${resolvedTemplate}`);
  }

  const existing = await prisma.document.findFirst({
    where: {
      userId: input.userId,
      type: "CV",
      title: input.title,
    },
    orderBy: { updatedAt: "desc" },
  });

  const data = {
    title: input.title,
    type: "CV" as const,
    status: "GENERATED" as const,
    templateId: template.id,
    content: input.content as Prisma.InputJsonValue,
  };

  if (!existing) {
    return prisma.document.create({
      data: {
        userId: input.userId,
        ...data,
        versions: {
          create: {
            version: 1,
            content: input.content as Prisma.InputJsonValue,
          },
        },
      },
      include: {
        template: {
          select: {
            id: true,
            slug: true,
            name: true,
          },
        },
        payments: {
          select: {
            id: true,
            status: true,
            provider: true,
            unlockedAt: true,
            updatedAt: true,
          },
          orderBy: { updatedAt: "desc" },
        },
      },
    });
  }

  const lastVersion = await prisma.documentVersion.findFirst({
    where: { documentId: existing.id },
    orderBy: { version: "desc" },
  });

  return prisma.document.update({
    where: { id: existing.id },
    data: {
      ...data,
      versions: {
        create: {
          version: (lastVersion?.version ?? 0) + 1,
          content: input.content as Prisma.InputJsonValue,
        },
      },
    },
    include: {
      template: {
        select: {
          id: true,
          slug: true,
          name: true,
        },
      },
      payments: {
        select: {
          id: true,
          status: true,
          provider: true,
          unlockedAt: true,
          updatedAt: true,
        },
        orderBy: { updatedAt: "desc" },
      },
    },
  });
}

export async function saveCoverLetterDocument(input: {
  userId: string;
  documentId?: string;
  title: string;
  content: CoverLetterContent;
}) {
  const existing = input.documentId
    ? await prisma.document.findFirst({
        where: {
          id: input.documentId,
          userId: input.userId,
          type: "COVER_LETTER",
        },
      })
    : null;

  if (!existing) {
    return prisma.document.create({
      data: {
        userId: input.userId,
        title: input.title,
        type: "COVER_LETTER",
        status: "GENERATED",
        content: input.content as Prisma.InputJsonValue,
        versions: {
          create: {
            version: 1,
            content: input.content as Prisma.InputJsonValue,
          },
        },
      },
      include: {
        template: {
          select: {
            id: true,
            slug: true,
            name: true,
          },
        },
        payments: {
          select: {
            id: true,
            status: true,
            provider: true,
            unlockedAt: true,
            updatedAt: true,
          },
          orderBy: { updatedAt: "desc" },
        },
      },
    });
  }

  const lastVersion = await prisma.documentVersion.findFirst({
    where: { documentId: existing.id },
    orderBy: { version: "desc" },
  });

  return prisma.document.update({
    where: { id: existing.id },
    data: {
      title: input.title,
      status: "GENERATED",
      content: input.content as Prisma.InputJsonValue,
      versions: {
        create: {
          version: (lastVersion?.version ?? 0) + 1,
          content: input.content as Prisma.InputJsonValue,
        },
      },
    },
    include: {
      template: {
        select: {
          id: true,
          slug: true,
          name: true,
        },
      },
      payments: {
        select: {
          id: true,
          status: true,
          provider: true,
          unlockedAt: true,
          updatedAt: true,
        },
        orderBy: { updatedAt: "desc" },
      },
    },
  });
}
