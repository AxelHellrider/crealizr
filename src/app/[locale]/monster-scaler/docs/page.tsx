import { getTranslations, setRequestLocale } from "next-intl/server";
import { SeoJsonLd } from "@/app/components/atoms/SeoJsonLd";
import { PageSection } from "@/app/components/atoms/PageSection";
import { PageHeader } from "@/app/components/atoms/PageHeader";
import { DocSections, type DocSection } from "@/app/components/molecules/DocSections";
import { CRTableToggle } from "./CRTableToggle";

export default async function ScaleDocsPage({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params;
    setRequestLocale(locale);
    const t = await getTranslations("monsterScalerDocs");
    const sections = t.raw("sections") as DocSection[];

    return (
        <PageSection>
            <SeoJsonLd
                locale={locale}
                path="/monster-scaler/docs"
                title={t("title")}
                description={t("description")}
                type="TechArticle"
                toolName="Monster Scaler"
            />
            <PageHeader title={t("title")} description={t("description")} />
            <DocSections sections={sections} note={t("note")}>
                <CRTableToggle />
            </DocSections>
        </PageSection>
    );
}
