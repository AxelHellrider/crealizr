import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageSection } from "@/app/components/atoms/PageSection";
import { PageHeader } from "@/app/components/atoms/PageHeader";
import { SeoJsonLd } from "@/app/components/atoms/SeoJsonLd";
import { buildAlternates } from "@/app/lib/seo";
import type { LegalSection } from "@/app/types/legal";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "about" });
    return {
        title: `${t("title")} | CRealizr`,
        description: t("description"),
        alternates: buildAlternates(locale, "/about"),
        openGraph: {
            type: "website",
            title: `${t("title")} | CRealizr`,
            description: t("description"),
            images: [{ url: "/og-default.svg", width: 1200, height: 630, alt: "CRealizr Toolkit" }],
        },
        twitter: {
            card: "summary_large_image",
            title: `${t("title")} | CRealizr`,
            description: t("description"),
            images: ["/og-default.svg"],
        },
    };
}

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params;
    setRequestLocale(locale);
    const t = await getTranslations("about");
    const sections = t.raw("sections") as LegalSection[];

    return (
        <PageSection>
            <SeoJsonLd
                locale={locale}
                path="/about"
                title={t("title")}
                description={t("description")}
                type="AboutPage"
            />
            <PageHeader title={t("title")} description={t("description")} />
            <p className="text-sm text-muted italic">{t("updated")}</p>

            <div className="grid gap-8">
                {sections.map((section, i) => (
                    <section key={i} className="rounded border border-gold/20 bg-card/40 p-6">
                        <h2 className="text-lg font-serif uppercase tracking-wide accent-gold">{section.heading}</h2>
                        <div className="mt-3 grid gap-3">
                            {section.body.map((paragraph, j) => (
                                <p key={j} className="text-muted leading-relaxed" dangerouslySetInnerHTML={{ __html: paragraph }} />
                            ))}
                        </div>
                    </section>
                ))}
            </div>
        </PageSection>
    );
}
